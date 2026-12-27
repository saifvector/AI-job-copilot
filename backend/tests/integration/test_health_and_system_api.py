import uuid
import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_root_health_endpoints(client: AsyncClient):
    # 1. GET /health (detailed=true)
    res = await client.get("/health?detailed=true")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] in ("healthy", "degraded")
    assert "database" in data
    assert "cache" in data

    # Default liveness contract
    liveness = await client.get("/health")
    assert liveness.status_code == 200
    assert liveness.json()["status"] in ("healthy", "degraded")

    # 2. GET /health/database
    db_res = await client.get("/health/database")
    assert db_res.status_code == 200
    db_data = db_res.json()
    assert db_data["connected"] is True

    # 3. GET /health/cache
    cache_res = await client.get("/health/cache")
    assert cache_res.status_code == 200
    cache_data = cache_res.json()
    assert cache_data["connected"] is True

    # 4. GET /health/ai
    ai_res = await client.get("/health/ai")
    assert ai_res.status_code == 200
    ai_data = ai_res.json()
    assert ai_data["provider"] == "Google Gemini"


@pytest.mark.asyncio
async def test_prometheus_metrics_endpoint(client: AsyncClient):
    res = await client.get("/metrics")
    assert res.status_code == 200
    assert "text/plain" in res.headers["content-type"]
    text = res.text
    assert "job_copilot_uptime_seconds" in text
    assert "job_copilot_http_requests_total" in text


@pytest.mark.asyncio
async def test_system_metrics_and_ai_costs(client: AsyncClient):
    # Metrics
    res = await client.get("/api/v1/system/metrics")
    assert res.status_code == 200
    data = res.json()
    assert "api_latency" in data
    assert "error_rates_by_category" in data

    # AI Costs
    cost_res = await client.get("/api/v1/system/ai-costs")
    assert cost_res.status_code == 200
    cost_data = cost_res.json()
    assert "total_tokens" in cost_data
    assert "by_model" in cost_data


@pytest.mark.asyncio
async def test_auth_token_issuance_and_refresh(unauth_client: AsyncClient):
    from tests.conftest import DEMO_USER_EMAIL, DEMO_USER_PASSWORD
    # 1. POST /api/v1/auth/token with real email & password
    token_res = await unauth_client.post(
        "/api/v1/auth/token",
        json={"email": DEMO_USER_EMAIL, "password": DEMO_USER_PASSWORD},
    )
    assert token_res.status_code == 200, token_res.text
    tokens = token_res.json()
    assert "access_token" in tokens
    assert "refresh_token" in tokens
    access_token = tokens["access_token"]
    refresh_token = tokens["refresh_token"]

    # 2. GET /api/v1/auth/session with Bearer token
    session_res = await unauth_client.get(
        "/api/v1/auth/session",
        headers={"Authorization": f"Bearer {access_token}"},
    )
    assert session_res.status_code == 200
    session_data = session_res.json()
    assert session_data["role"] == "candidate"

    # 3. POST /api/v1/auth/refresh (rotates session cookie/token)
    refresh_res = await unauth_client.post(
        "/api/v1/auth/refresh",
        json={"refresh_token": refresh_token},
        headers={"Authorization": f"Bearer {access_token}"},
    )
    assert refresh_res.status_code == 200, refresh_res.text

    # Old access token bound to rotated session must now be rejected
    stale_res = await unauth_client.get(
        "/api/v1/auth/session",
        headers={"Authorization": f"Bearer {access_token}"},
    )
    assert stale_res.status_code == 401

    # 4. POST /api/v1/auth/revoke using the newly rotated session cookie
    from core.config import settings
    csrf = unauth_client.cookies.get(settings.CSRF_COOKIE_NAME, "")
    revoke_res = await unauth_client.post(
        "/api/v1/auth/revoke",
        json={"revoke_all_sessions": False},
        headers={"X-CSRF-Token": csrf} if csrf else {},
    )
    assert revoke_res.status_code == 200, revoke_res.text


@pytest.mark.asyncio
async def test_audit_logs_query(client: AsyncClient):
    res = await client.get("/api/v1/audit-logs?limit=10")
    assert res.status_code == 200
    data = res.json()
    assert "total" in data
    assert "items" in data
    assert isinstance(data["items"], list)


@pytest.mark.asyncio
async def test_backups_api_workflow(client: AsyncClient, db_session):
    from core.security.tokens import TokenService
    from models.user import UserModel

    # Candidate role must be forbidden from backup operations
    forbidden_res = await client.get("/api/v1/system/backups")
    assert forbidden_res.status_code == 403

    # Provision admin user and authenticate
    admin_id = uuid.uuid4()
    admin = UserModel(
        id=admin_id,
        name="Admin Tester",
        email=f"admin_{uuid.uuid4().hex[:8]}@example.com",
        role="admin",
        is_active=True,
        is_verified=True,
    )
    db_session.add(admin)
    await db_session.commit()
    admin_token, _, _ = TokenService.create_access_token(user_id=admin_id, role="admin")
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    # 1. Create backup
    create_res = await client.post(
        "/api/v1/system/backups/create",
        json={"backup_type": "api_test", "notes": "API test backup"},
        headers=admin_headers,
    )
    assert create_res.status_code == 201
    manifest = create_res.json()
    backup_id = manifest["backup_id"]

    # 2. List backups
    list_res = await client.get("/api/v1/system/backups", headers=admin_headers)
    assert list_res.status_code == 200
    backups = list_res.json()["backups"]
    assert any(b["backup_id"] == backup_id for b in backups)

    # 3. Validate backup
    val_res = await client.post(f"/api/v1/system/backups/validate?backup_id={backup_id}", headers=admin_headers)
    assert val_res.status_code == 200
    assert val_res.json()["is_valid"] is True

    # 4. Dry-run restore
    restore_res = await client.post(
        "/api/v1/system/backups/restore",
        json={"backup_id": backup_id, "dry_run": True, "confirm": False},
        headers=admin_headers,
    )
    assert restore_res.status_code == 200
    assert restore_res.json()["dry_run"] is True
