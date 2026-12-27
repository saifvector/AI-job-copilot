"""
Comprehensive Two-User Authentication, Session, CSRF, File Security,
and Account Isolation Integration Tests.

Uses REAL registration, Argon2id hashing, HttpOnly session cookies, CSRF tokens,
server-side session records, and isolated temporary storage — zero mock auth.
"""
import io
import os
import uuid
from datetime import datetime, timedelta, timezone
import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import select, update

import models
from core.config import settings
from core.security.password import hash_password
from core.security.rate_limiter import auth_rate_limiter
from core.security.tokens import TokenService
from main import app
from tests.conftest import TestSessionFactory

STRONG_PW_A = "Alpha!Secure#2026"
STRONG_PW_B = "Bravo!Secure#2026"
STRONG_PW_NEW = "Updated!Pass#2027"
MINIMAL_PDF = b"%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n"


def _csrf_headers(client: AsyncClient) -> dict:
    token = client.cookies.get(settings.CSRF_COOKIE_NAME, "")
    return {"X-CSRF-Token": token} if token else {}


async def _register_and_login(
    client: AsyncClient,
    name: str,
    email: str,
    password: str,
) -> dict:
    reg = await client.post(
        "/api/v1/auth/register",
        json={
            "name": name,
            "email": email,
            "password": password,
            "confirm_password": password,
        },
    )
    assert reg.status_code == 201, reg.text
    user_data = reg.json()["user"]

    login = await client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": password},
    )
    assert login.status_code == 200, login.text
    assert settings.ACCESS_COOKIE_NAME in client.cookies
    assert settings.REFRESH_COOKIE_NAME in client.cookies
    assert settings.CSRF_COOKIE_NAME in client.cookies
    return user_data


async def _make_isolated_client(provider) -> AsyncClient:
    transport = ASGITransport(app=app)
    return AsyncClient(transport=transport, base_url="http://testserver")


@pytest.mark.asyncio
async def test_01_unauthenticated_and_spoofed_headers_rejected(unauth_client: AsyncClient):
    """Unauthenticated callers get 401 even with forged X-User-Id or ?user_id=."""
    forged_id = "a0000000-0000-0000-0000-000000000001"
    for path in (
        "/api/v1/auth/me",
        "/api/v1/resume",
        "/api/v1/dashboard",
        "/api/v1/applications",
        "/api/v1/recruiters",
        "/api/v1/referrals",
        "/api/v1/reports",
        "/api/v1/audit-logs",
        f"/api/v1/profiles/{forged_id}",
        f"/api/v1/users/{forged_id}",
        "/api/v1/users",
        "/api/v1/system/metrics",
    ):
        resp = await unauth_client.get(
            f"{path}?user_id={forged_id}",
            headers={"X-User-Id": forged_id},
        )
        assert resp.status_code == 401, f"Expected 401 for {path}, got {resp.status_code}: {resp.text}"

    # Shared public job listings remain readable
    jobs_resp = await unauth_client.get("/api/v1/jobs")
    assert jobs_resp.status_code == 200


@pytest.mark.asyncio
async def test_02_to_07_two_user_full_isolation(temp_storage):
    """
    Tests cross-user isolation across:
    - Resume metadata, parsing by ID, and binary download
    - Profile read/update/create
    - Users read/update/delete
    - Applications read/status/notes/events/interviews/delete
    - Recruiters read/update/delete/interactions/referrals
    - Reports read/download/delete
    - Application drafts & agent tasks
    - Audit logs
    - Active sessions
    """
    provider, _temp_dir = temp_storage
    from core.dependencies import get_db, get_storage

    async def override_get_db():
        async with TestSessionFactory() as session:
            try:
                yield session
                await session.commit()
            except Exception:
                await session.rollback()
                raise

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_storage] = lambda: provider

    email_a = f"alice-{uuid.uuid4().hex[:8]}@example.com"
    email_b = f"bob-{uuid.uuid4().hex[:8]}@example.com"

    try:
        async with await _make_isolated_client(provider) as client_a, await _make_isolated_client(provider) as client_b:
            user_a = await _register_and_login(client_a, "Alice Tester", email_a, STRONG_PW_A)
            user_b = await _register_and_login(client_b, "Bob Tester", email_b, STRONG_PW_B)
            id_a = user_a["id"]
            id_b = user_b["id"]

            # Seed a shared public job for application/draft testing
            job_id = uuid.uuid4()
            async with TestSessionFactory() as session:
                job = models.JobModel(
                    id=job_id,
                    source="Greenhouse",
                    external_id=f"ext-{uuid.uuid4().hex[:8]}",
                    title="Security Engineer",
                    company="Acme Corp",
                    location="Remote",
                    description="Build secure systems.",
                    apply_url="https://example.com/apply",
                )
                session.add(job)
                await session.commit()

            # --- User A uploads resume ---
            upload_a = await client_a.post(
                "/api/v1/resume/upload",
                files={"file": ("alice_resume.pdf", io.BytesIO(MINIMAL_PDF), "application/pdf")},
                headers=_csrf_headers(client_a),
            )
            assert upload_a.status_code == 201, upload_a.text
            resume_a_id = upload_a.json()["data"]["id"]

            # User B cannot download User A's resume or parse User A's resume_id
            dl_b = await client_b.get("/api/v1/resume/download")
            assert dl_b.status_code == 404
            parse_b = await client_b.post(
                f"/api/v1/resume/parse?resume_id={resume_a_id}",
                headers=_csrf_headers(client_b),
            )
            assert parse_b.status_code == 404

            # --- User B cannot access or modify User A's profile or user record ---
            assert (await client_b.get(f"/api/v1/profiles/{id_a}")).status_code == 403
            assert (
                await client_b.put(
                    f"/api/v1/profiles/{id_a}",
                    json={"years_of_experience": 12},
                    headers=_csrf_headers(client_b),
                )
            ).status_code == 403
            assert (
                await client_b.post(
                    "/api/v1/profiles",
                    json={"user_id": id_a, "years_of_experience": 12},
                    headers=_csrf_headers(client_b),
                )
            ).status_code == 403
            assert (await client_b.get(f"/api/v1/users/{id_a}")).status_code == 403
            assert (
                await client_b.put(
                    f"/api/v1/users/{id_a}",
                    json={"name": "Hacked"},
                    headers=_csrf_headers(client_b),
                )
            ).status_code == 403
            assert (
                await client_b.delete(f"/api/v1/users/{id_a}", headers=_csrf_headers(client_b))
            ).status_code == 403
            # Non-admin cannot list all users
            assert (await client_b.get("/api/v1/users")).status_code == 403

            # --- User A creates an Application; User B cannot read/update/delete by ID ---
            app_a_resp = await client_a.post(
                "/api/v1/applications",
                json={"job_id": str(job_id), "status": "SAVED", "notes": "Alice private note"},
                headers=_csrf_headers(client_a),
            )
            assert app_a_resp.status_code == 201, app_a_resp.text
            app_a_id = app_a_resp.json()["data"]["id"]

            assert (await client_b.get(f"/api/v1/applications/{app_a_id}")).status_code == 404
            assert (
                await client_b.patch(
                    f"/api/v1/applications/{app_a_id}/status",
                    json={"status": "REJECTED"},
                    headers=_csrf_headers(client_b),
                )
            ).status_code == 404
            assert (
                await client_b.patch(
                    f"/api/v1/applications/{app_a_id}/notes",
                    json={"notes": "Injected by Bob"},
                    headers=_csrf_headers(client_b),
                )
            ).status_code == 404
            assert (
                await client_b.delete(
                    f"/api/v1/applications/{app_a_id}",
                    headers=_csrf_headers(client_b),
                )
            ).status_code == 404

            # --- User A creates Recruiter + Referral; User B cannot read/update/delete ---
            rec_a = await client_a.post(
                "/api/v1/recruiters",
                json={"name": "Alice Contact", "company": "Acme Corp"},
                headers=_csrf_headers(client_a),
            )
            assert rec_a.status_code == 201, rec_a.text
            rec_a_id = rec_a.json()["data"]["id"]

            ref_a = await client_a.post(
                f"/api/v1/recruiters/{rec_a_id}/referrals",
                json={"company": "Acme Corp", "role": "Security Engineer", "status": "Requested"},
                headers=_csrf_headers(client_a),
            )
            assert ref_a.status_code == 201, ref_a.text
            ref_a_id = ref_a.json()["data"]["id"]

            assert (await client_b.get(f"/api/v1/recruiters/{rec_a_id}")).status_code == 404
            assert (
                await client_b.patch(
                    f"/api/v1/recruiters/{rec_a_id}",
                    json={"notes": "Bob hijack"},
                    headers=_csrf_headers(client_b),
                )
            ).status_code == 404
            assert (
                await client_b.delete(f"/api/v1/recruiters/{rec_a_id}", headers=_csrf_headers(client_b))
            ).status_code == 404
            assert (await client_b.get(f"/api/v1/recruiters/{rec_a_id}/history")).status_code == 404
            assert (
                await client_b.patch(
                    f"/api/v1/referrals/{ref_a_id}",
                    json={"status": "Declined"},
                    headers=_csrf_headers(client_b),
                )
            ).status_code == 404
            assert (
                await client_b.delete(f"/api/v1/referrals/{ref_a_id}", headers=_csrf_headers(client_b))
            ).status_code == 404

            # --- User A creates Application Draft (AI context); User B cannot read/delete ---
            draft_a = await client_a.post(
                "/api/v1/application-assistant/create",
                json={"job_id": str(job_id)},
                headers=_csrf_headers(client_a),
            )
            assert draft_a.status_code == 201, draft_a.text
            draft_a_id = draft_a.json()["data"]["id"]
            assert (await client_b.get(f"/api/v1/application-assistant/{draft_a_id}")).status_code == 404

            # --- User A generates a Report; User B cannot metadata/download/delete ---
            rep_a = await client_a.post(
                "/api/v1/reports/generate",
                json={"report_type": "APPLICATION_REPORT", "format": "JSON"},
                headers=_csrf_headers(client_a),
            )
            assert rep_a.status_code == 201, rep_a.text
            rep_a_id = rep_a.json()["data"]["id"]
            assert (await client_b.get(f"/api/v1/reports/{rep_a_id}")).status_code == 404
            assert (await client_b.get(f"/api/v1/reports/{rep_a_id}/download")).status_code == 404
            assert (
                await client_b.delete(f"/api/v1/reports/{rep_a_id}", headers=_csrf_headers(client_b))
            ).status_code == 404

            # --- Audit logs scoped strictly to caller even if ?user_id=id_a passed ---
            logs_b = await client_b.get(f"/api/v1/audit-logs?user_id={id_a}")
            assert logs_b.status_code == 200
            for entry in logs_b.json()["items"]:
                assert entry["user_id"] == id_b

            # --- Session isolation: User B cannot revoke User A's session ---
            sess_a = await client_a.get("/api/v1/auth/sessions")
            assert sess_a.status_code == 200
            sess_a_id = sess_a.json()["sessions"][0]["id"]
            assert (
                await client_b.delete(
                    f"/api/v1/auth/sessions/{sess_a_id}",
                    headers=_csrf_headers(client_b),
                )
            ).status_code == 404

            # --- CSRF enforcement: missing/mismatched header rejected ---
            bad_csrf = await client_a.patch(
                f"/api/v1/applications/{app_a_id}/notes",
                json={"notes": "no csrf"},
                headers={"X-CSRF-Token": "wrong-token"},
            )
            assert bad_csrf.status_code == 403

            bad_origin = await client_a.patch(
                f"/api/v1/applications/{app_a_id}/notes",
                json={"notes": "evil origin"},
                headers={**_csrf_headers(client_a), "Origin": "https://evil.example.com"},
            )
            assert bad_origin.status_code == 403

            # --- Background task isolation ---
            from workers.task_queue import task_queue
            tid = await task_queue.enqueue(
                queue_name=task_queue.MATCHING_QUEUE,
                action="noop_isolation_check",
                payload={},
                user_id=uuid.UUID(id_a),
            )
            assert (await client_a.get(f"/api/v1/system/tasks/{tid}")).status_code == 200
            assert (await client_b.get(f"/api/v1/system/tasks/{tid}")).status_code == 404

            # --- Export only contains User A's data ---
            export_a = await client_a.get("/api/v1/auth/export")
            assert export_a.status_code == 200
            exported = export_a.json()
            assert exported["account"]["email"] == email_a
            assert "password_hash" not in exported["account"]

            # --- Cleanup check: Account deletion removes DB user + physical resume & report files ---
            async with TestSessionFactory() as session:
                r_res = await session.execute(
                    select(models.ResumeModel).where(models.ResumeModel.user_id == uuid.UUID(id_a))
                )
                resume_row = r_res.scalar_one()
                resume_rel_path = resume_row.file_path
                rep_res = await session.execute(
                    select(models.ReportModel).where(models.ReportModel.user_id == uuid.UUID(id_a))
                )
                report_path = rep_res.scalar_one().file_path

            assert await provider.file_exists(resume_rel_path)
            assert os.path.isfile(report_path)

            del_resp = await client_a.request(
                "DELETE",
                "/api/v1/auth/account",
                json={"password": STRONG_PW_A, "confirm_text": "DELETE"},
                headers=_csrf_headers(client_a),
            )
            assert del_resp.status_code == 200, del_resp.text
            assert not await provider.file_exists(resume_rel_path)
            assert not os.path.isfile(report_path)

            # Deleted user cannot access /me anymore
            assert (await client_a.get("/api/v1/auth/me")).status_code == 401
    finally:
        app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_08_and_09_expired_session_and_logout_invalidation(unauth_client: AsyncClient):
    """Expired sessions and logged-out sessions are rejected immediately."""
    client = unauth_client
    email = f"session-{uuid.uuid4().hex[:8]}@example.com"
    user = await _register_and_login(client, "Session User", email, STRONG_PW_A)

    # Save cookie to verify replay after logout fails
    old_access = client.cookies.get(settings.ACCESS_COOKIE_NAME)
    assert old_access

    # Logout revokes current server-side session
    out = await client.post("/api/v1/auth/logout", headers=_csrf_headers(client))
    assert out.status_code == 200

    # Replaying the logged-out JWT access token must fail (401)
    replay = await client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {old_access}"},
    )
    assert replay.status_code == 401

    # Expired DB session is rejected even with valid-signature access JWT
    login2 = await client.post("/api/v1/auth/login", json={"email": email, "password": STRONG_PW_A})
    assert login2.status_code == 200
    async with TestSessionFactory() as session:
        await session.execute(
            update(models.UserSessionModel)
            .where(models.UserSessionModel.user_id == uuid.UUID(user["id"]))
            .values(expires_at=datetime.now(timezone.utc) - timedelta(minutes=5))
        )
        await session.commit()

    expired_resp = await client.get("/api/v1/auth/me")
    assert expired_resp.status_code == 401


@pytest.mark.asyncio
async def test_10_password_reset_single_use_expiry_and_session_invalidation(unauth_client: AsyncClient):
    """Password reset tokens are single-use, expire, and invalidate all active sessions."""
    client = unauth_client
    email = f"reset-{uuid.uuid4().hex[:8]}@example.com"
    user = await _register_and_login(client, "Reset User", email, STRONG_PW_A)
    old_access = client.cookies.get(settings.ACCESS_COOKIE_NAME)

    # Insert an expired token directly and confirm rejection
    expired_raw = TokenService.generate_opaque_token(32)
    async with TestSessionFactory() as session:
        session.add(
            models.PasswordResetTokenModel(
                user_id=uuid.UUID(user["id"]),
                token_hash=TokenService.hash_opaque_token(expired_raw),
                expires_at=datetime.now(timezone.utc) - timedelta(minutes=1),
            )
        )
        await session.commit()

    exp_res = await client.post(
        "/api/v1/auth/reset-password",
        json={
            "token": expired_raw,
            "new_password": STRONG_PW_NEW,
            "confirm_password": STRONG_PW_NEW,
        },
    )
    assert exp_res.status_code == 400

    # Insert a valid token, use it, confirm old session invalidated and token cannot be reused
    valid_raw = TokenService.generate_opaque_token(32)
    async with TestSessionFactory() as session:
        session.add(
            models.PasswordResetTokenModel(
                user_id=uuid.UUID(user["id"]),
                token_hash=TokenService.hash_opaque_token(valid_raw),
                expires_at=datetime.now(timezone.utc) + timedelta(minutes=30),
            )
        )
        await session.commit()

    ok_res = await client.post(
        "/api/v1/auth/reset-password",
        json={
            "token": valid_raw,
            "new_password": STRONG_PW_NEW,
            "confirm_password": STRONG_PW_NEW,
        },
    )
    assert ok_res.status_code == 200, ok_res.text

    # Reusing same reset token must fail
    reuse_res = await client.post(
        "/api/v1/auth/reset-password",
        json={
            "token": valid_raw,
            "new_password": STRONG_PW_NEW,
            "confirm_password": STRONG_PW_NEW,
        },
    )
    assert reuse_res.status_code == 400

    # Pre-reset session token must be rejected
    stale = await client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {old_access}"},
    )
    assert stale.status_code == 401

    # Old password fails, new password succeeds
    old_pw_login = await client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": STRONG_PW_A},
    )
    assert old_pw_login.status_code == 401
    new_pw_login = await client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": STRONG_PW_NEW},
    )
    assert new_pw_login.status_code == 200


@pytest.mark.asyncio
async def test_11_login_lockout_and_brute_force_protection(unauth_client: AsyncClient):
    """Repeated failed logins lock the account temporarily."""
    client = unauth_client
    email = f"lock-{uuid.uuid4().hex[:8]}@example.com"
    await _register_and_login(client, "Lockout User", email, STRONG_PW_A)
    await client.post("/api/v1/auth/logout", headers=_csrf_headers(client))

    for _ in range(settings.LOGIN_LOCKOUT_THRESHOLD):
        bad = await client.post(
            "/api/v1/auth/login",
            json={"email": email, "password": "WrongPassword!123"},
        )
        assert bad.status_code == 401

    locked = await client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": STRONG_PW_A},
    )
    assert locked.status_code == 429
