"""
Production Authentication, Session Management, Email Verification,
Password Recovery, Data Export, and Account Deletion Service.
"""
import os
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Tuple
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from core.config import settings
from core.email import (
    EmailDeliveryResult,
    send_password_reset_email,
    send_verification_email,
)
from core.exceptions import (
    AuthenticationException,
    BadRequestException,
    ConflictException,
    ForbiddenException,
    NotFoundException,
    RateLimitException,
    TokenExpiredException,
    TokenRevokedException,
    ValidationException,
)
from core.logging import get_logger
from core.security.password import (
    hash_password,
    needs_rehash,
    validate_password_strength,
    verify_password,
)
from core.security.tokens import TokenService, token_blacklist
from core.storage.base import StorageProvider
from core.storage.factory import get_storage_provider
from models.application import ApplicationModel
from models.application_draft import ApplicationDraftModel
from models.audit_log import AuditLogModel
from models.auth import (
    EmailVerificationTokenModel,
    PasswordResetTokenModel,
    UserSessionModel,
)
from models.certification import CertificationModel
from models.education import EducationModel
from models.experience import ExperienceModel
from models.interview_preparation import InterviewPreparationModel
from models.match_result import MatchResultModel
from models.mock_interview import MockInterviewModel
from models.profile import ProfileModel
from models.project import ProjectModel
from models.recruiter import RecruiterModel
from models.report import ReportModel
from models.resume import ResumeModel
from models.skill import SkillModel
from models.tailored_resume import TailoredResumeModel
from models.user import UserModel
from services.audit_log_service import AuditLogService

logger = get_logger("services.auth")


def _as_utc(dt: Optional[datetime]) -> Optional[datetime]:
    if dt is None:
        return None
    return dt if dt.tzinfo is not None else dt.replace(tzinfo=timezone.utc)


def _normalize_email(email: str) -> str:
    return email.strip().lower()


def _serialize_dt(dt: Optional[datetime]) -> Optional[str]:
    if dt is None:
        return None
    return _as_utc(dt).isoformat()


class AuthService:
    def __init__(
        self,
        session: AsyncSession,
        storage_provider: Optional[StorageProvider] = None,
    ) -> None:
        self.session = session
        self.storage = storage_provider or get_storage_provider()
        self.audit = AuditLogService(session)

    # ------------------------------------------------------------------
    # Internal helpers
    # ------------------------------------------------------------------
    async def _get_user_by_email(self, email: str) -> Optional[UserModel]:
        stmt = select(UserModel).where(UserModel.email == _normalize_email(email))
        res = await self.session.execute(stmt)
        return res.scalar_one_or_none()

    async def _get_user_by_id(self, user_id: uuid.UUID) -> Optional[UserModel]:
        stmt = select(UserModel).where(UserModel.id == user_id)
        res = await self.session.execute(stmt)
        return res.scalar_one_or_none()

    async def _create_verification_token(self, user_id: uuid.UUID) -> str:
        # Invalidate any prior unused tokens for this user
        await self.session.execute(
            update(EmailVerificationTokenModel)
            .where(
                EmailVerificationTokenModel.user_id == user_id,
                EmailVerificationTokenModel.used_at.is_(None),
            )
            .values(used_at=datetime.now(timezone.utc))
        )
        raw_token = TokenService.generate_opaque_token(32)
        token_hash = TokenService.hash_opaque_token(raw_token)
        expires_at = datetime.now(timezone.utc) + timedelta(
            hours=settings.EMAIL_VERIFICATION_EXPIRE_HOURS
        )
        record = EmailVerificationTokenModel(
            user_id=user_id,
            token_hash=token_hash,
            expires_at=expires_at,
        )
        self.session.add(record)
        await self.session.flush()
        return raw_token

    async def _create_password_reset_token(self, user_id: uuid.UUID) -> str:
        # Invalidate any prior unused reset tokens for this user
        await self.session.execute(
            update(PasswordResetTokenModel)
            .where(
                PasswordResetTokenModel.user_id == user_id,
                PasswordResetTokenModel.used_at.is_(None),
            )
            .values(used_at=datetime.now(timezone.utc))
        )
        raw_token = TokenService.generate_opaque_token(32)
        token_hash = TokenService.hash_opaque_token(raw_token)
        expires_at = datetime.now(timezone.utc) + timedelta(
            minutes=settings.PASSWORD_RESET_EXPIRE_MINUTES
        )
        record = PasswordResetTokenModel(
            user_id=user_id,
            token_hash=token_hash,
            expires_at=expires_at,
        )
        self.session.add(record)
        await self.session.flush()
        return raw_token

    async def _issue_session_tokens(
        self,
        user: UserModel,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
        token_family_id: Optional[str] = None,
    ) -> Tuple[str, str, int, UserSessionModel]:
        now = datetime.now(timezone.utc)
        raw_refresh = TokenService.generate_opaque_token(48)
        refresh_hash = TokenService.hash_opaque_token(raw_refresh)
        family_id = token_family_id or str(uuid.uuid4())
        expires_at = now + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)

        db_session = UserSessionModel(
            id=uuid.uuid4(),
            user_id=user.id,
            refresh_token_hash=refresh_hash,
            token_family_id=family_id,
            ip_address=ip_address[:45] if ip_address else None,
            user_agent=user_agent[:512] if user_agent else None,
            expires_at=expires_at,
            last_used_at=now,
        )
        self.session.add(db_session)
        await self.session.flush()

        access_expires_sec = settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
        access_token, jti, expires_in = TokenService.create_access_token(
            user_id=user.id,
            role=user.role,
            additional_claims={"sid": str(db_session.id)},
            expires_delta_seconds=access_expires_sec,
        )
        return access_token, raw_refresh, expires_in, db_session

    async def _revoke_all_sessions(self, user_id: uuid.UUID, exclude_session_id: Optional[uuid.UUID] = None) -> None:
        now = datetime.now(timezone.utc)
        stmt = (
            update(UserSessionModel)
            .where(
                UserSessionModel.user_id == user_id,
                UserSessionModel.revoked_at.is_(None),
            )
        )
        if exclude_session_id is not None:
            stmt = stmt.where(UserSessionModel.id != exclude_session_id)
        await self.session.execute(stmt.values(revoked_at=now))
        if exclude_session_id is None:
            token_blacklist.revoke_all_user_sessions(str(user_id))

    # ------------------------------------------------------------------
    # Public Auth Operations
    # ------------------------------------------------------------------
    async def register(
        self,
        name: str,
        email: str,
        password: str,
        confirm_password: str,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
    ) -> Tuple[UserModel, EmailDeliveryResult]:
        clean_name = name.strip()
        if not clean_name:
            raise ValidationException("Name is required.")
        clean_email = _normalize_email(email)

        if password != confirm_password:
            raise ValidationException("Passwords do not match.")

        validate_password_strength(password, email=clean_email)

        existing = await self._get_user_by_email(clean_email)
        if existing:
            raise ConflictException("An account with this email address already exists.")

        user = UserModel(
            id=uuid.uuid4(),
            name=clean_name,
            email=clean_email,
            password_hash=hash_password(password),
            role="candidate",
            is_active=True,
            is_verified=False,
            failed_login_attempts=0,
        )
        self.session.add(user)
        await self.session.flush()

        # Initialize blank isolated profile owned strictly by this user
        profile = ProfileModel(
            id=uuid.uuid4(),
            user_id=user.id,
            preferred_roles=[],
            preferred_locations=[],
            years_of_experience=0,
        )
        self.session.add(profile)

        raw_verif = await self._create_verification_token(user.id)
        delivery = await send_verification_email(user.email, user.name, raw_verif)

        await self.audit.log_auth_event(
            user_id=user.id,
            event_name="AUTH_REGISTER",
            details={"email_delivery_status": delivery.status},
            ip_address=ip_address,
            user_agent=user_agent,
        )
        await self.session.refresh(user)
        return user, delivery

    async def login(
        self,
        email: str,
        password: str,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
    ) -> Tuple[UserModel, str, str, int, UserSessionModel]:
        clean_email = _normalize_email(email)
        user = await self._get_user_by_email(clean_email)
        now = datetime.now(timezone.utc)

        if user and user.locked_until:
            locked_until = _as_utc(user.locked_until)
            if locked_until and locked_until > now:
                remaining_mins = max(1, int((locked_until - now).total_seconds() // 60) + 1)
                await self.audit.log_auth_event(
                    user_id=user.id,
                    event_name="AUTH_LOGIN_LOCKED",
                    ip_address=ip_address,
                    user_agent=user_agent,
                )
                await self.session.commit()
                raise RateLimitException(
                    message=f"Account temporarily locked due to repeated failed attempts. Try again in {remaining_mins} minute(s).",
                    retry_after=remaining_mins * 60,
                )

        # Always run Argon2id verify (constant-time dummy hash if user missing)
        valid_pw = verify_password(password, user.password_hash if user else None)

        if not user or not user.is_active or not valid_pw:
            if user and user.is_active:
                user.failed_login_attempts = (user.failed_login_attempts or 0) + 1
                if user.failed_login_attempts >= settings.LOGIN_LOCKOUT_THRESHOLD:
                    user.locked_until = now + timedelta(minutes=settings.LOGIN_LOCKOUT_MINUTES)
                    user.failed_login_attempts = 0
                self.session.add(user)
                await self.session.flush()
                await self.audit.log_auth_event(
                    user_id=user.id,
                    event_name="AUTH_LOGIN_FAILED",
                    ip_address=ip_address,
                    user_agent=user_agent,
                )
            else:
                await self.audit.log_auth_event(
                    user_id=None,
                    event_name="AUTH_LOGIN_FAILED_UNKNOWN",
                    ip_address=ip_address,
                    user_agent=user_agent,
                )
            # Commit lockout counters and audit trail before raising 401
            # so the request dependency rollback cannot erase failed attempts.
            await self.session.commit()
            raise AuthenticationException("Invalid email or password.")

        if settings.REQUIRE_VERIFIED_EMAIL_FOR_LOGIN and not user.is_verified:
            raise ForbiddenException("Please verify your email address before signing in.")

        # Reset lockout counters and upgrade hash if parameters changed
        user.failed_login_attempts = 0
        user.locked_until = None
        if user.password_hash and needs_rehash(user.password_hash):
            user.password_hash = hash_password(password)
        self.session.add(user)
        await self.session.flush()

        access_token, raw_refresh, expires_in, db_session = await self._issue_session_tokens(
            user=user,
            ip_address=ip_address,
            user_agent=user_agent,
        )

        await self.audit.log_auth_event(
            user_id=user.id,
            event_name="AUTH_LOGIN",
            token_id=str(db_session.id),
            ip_address=ip_address,
            user_agent=user_agent,
        )
        return user, access_token, raw_refresh, expires_in, db_session

    async def refresh_session(
        self,
        raw_refresh_token: str,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
    ) -> Tuple[UserModel, str, str, int, UserSessionModel]:
        if not raw_refresh_token:
            raise AuthenticationException("Refresh token missing.")

        token_hash = TokenService.hash_opaque_token(raw_refresh_token)
        stmt = select(UserSessionModel).where(UserSessionModel.refresh_token_hash == token_hash)
        res = await self.session.execute(stmt)
        existing = res.scalar_one_or_none()

        if not existing:
            raise AuthenticationException("Invalid refresh session.")

        now = datetime.now(timezone.utc)
        if existing.revoked_at is not None:
            # Refresh token reuse detected -> revoke entire token family
            await self.session.execute(
                update(UserSessionModel)
                .where(
                    UserSessionModel.token_family_id == existing.token_family_id,
                    UserSessionModel.revoked_at.is_(None),
                )
                .values(revoked_at=now)
            )
            await self.audit.log_auth_event(
                user_id=existing.user_id,
                event_name="AUTH_REFRESH_REUSE_DETECTED",
                token_id=str(existing.id),
                ip_address=ip_address,
                user_agent=user_agent,
            )
            raise TokenRevokedException("Session token reuse detected. Please sign in again.")

        exp = _as_utc(existing.expires_at)
        if exp is None or exp <= now:
            existing.revoked_at = now
            self.session.add(existing)
            await self.session.flush()
            raise TokenExpiredException("Session has expired. Please sign in again.")

        user = await self._get_user_by_id(existing.user_id)
        if not user or not user.is_active:
            existing.revoked_at = now
            self.session.add(existing)
            await self.session.flush()
            raise AuthenticationException("Account is unavailable.")

        # Rotate: revoke old session and create replacement in same family
        existing.revoked_at = now
        existing.last_used_at = now
        self.session.add(existing)
        await self.session.flush()

        access_token, new_refresh, expires_in, new_session = await self._issue_session_tokens(
            user=user,
            ip_address=ip_address or existing.ip_address,
            user_agent=user_agent or existing.user_agent,
            token_family_id=existing.token_family_id,
        )

        await self.audit.log_auth_event(
            user_id=user.id,
            event_name="AUTH_TOKEN_ROTATED",
            token_id=str(new_session.id),
            ip_address=ip_address,
            user_agent=user_agent,
        )
        return user, access_token, new_refresh, expires_in, new_session

    async def logout(
        self,
        user_id: Optional[uuid.UUID],
        session_id: Optional[uuid.UUID] = None,
        raw_refresh_token: Optional[str] = None,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
    ) -> None:
        now = datetime.now(timezone.utc)
        target_session: Optional[UserSessionModel] = None

        if session_id is not None:
            res = await self.session.execute(
                select(UserSessionModel).where(UserSessionModel.id == session_id)
            )
            target_session = res.scalar_one_or_none()
        elif raw_refresh_token:
            token_hash = TokenService.hash_opaque_token(raw_refresh_token)
            res = await self.session.execute(
                select(UserSessionModel).where(UserSessionModel.refresh_token_hash == token_hash)
            )
            target_session = res.scalar_one_or_none()

        if target_session and (user_id is None or target_session.user_id == user_id):
            target_session.revoked_at = now
            self.session.add(target_session)
            await self.session.flush()
            await self.audit.log_auth_event(
                user_id=target_session.user_id,
                event_name="AUTH_LOGOUT",
                token_id=str(target_session.id),
                ip_address=ip_address,
                user_agent=user_agent,
            )

    async def logout_all(
        self,
        user_id: uuid.UUID,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
    ) -> None:
        await self._revoke_all_sessions(user_id)
        await self.audit.log_auth_event(
            user_id=user_id,
            event_name="AUTH_LOGOUT_ALL",
            ip_address=ip_address,
            user_agent=user_agent,
        )

    # ------------------------------------------------------------------
    # Email Verification
    # ------------------------------------------------------------------
    async def verify_email(
        self,
        raw_token: str,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
    ) -> UserModel:
        token_hash = TokenService.hash_opaque_token(raw_token.strip())
        res = await self.session.execute(
            select(EmailVerificationTokenModel).where(
                EmailVerificationTokenModel.token_hash == token_hash
            )
        )
        record = res.scalar_one_or_none()
        now = datetime.now(timezone.utc)

        if not record or record.used_at is not None:
            raise BadRequestException("Verification link is invalid or has already been used.")
        exp = _as_utc(record.expires_at)
        if exp is None or exp <= now:
            raise BadRequestException("Verification link has expired. Please request a new one.")

        user = await self._get_user_by_id(record.user_id)
        if not user or not user.is_active:
            raise BadRequestException("Verification link is invalid.")

        record.used_at = now
        user.is_verified = True
        user.email_verified_at = now
        self.session.add(record)
        self.session.add(user)
        await self.session.flush()

        await self.audit.log_auth_event(
            user_id=user.id,
            event_name="AUTH_EMAIL_VERIFIED",
            ip_address=ip_address,
            user_agent=user_agent,
        )
        return user

    async def resend_verification(
        self,
        email: str,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
    ) -> Optional[EmailDeliveryResult]:
        user = await self._get_user_by_email(email)
        if not user or not user.is_active or user.is_verified:
            return None
        raw_token = await self._create_verification_token(user.id)
        delivery = await send_verification_email(user.email, user.name, raw_token)
        await self.audit.log_auth_event(
            user_id=user.id,
            event_name="AUTH_VERIFICATION_RESENT",
            details={"email_delivery_status": delivery.status},
            ip_address=ip_address,
            user_agent=user_agent,
        )
        return delivery

    # ------------------------------------------------------------------
    # Password Recovery & Change
    # ------------------------------------------------------------------
    async def forgot_password(
        self,
        email: str,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
    ) -> Optional[EmailDeliveryResult]:
        user = await self._get_user_by_email(email)
        if not user or not user.is_active:
            return None
        raw_token = await self._create_password_reset_token(user.id)
        delivery = await send_password_reset_email(user.email, user.name, raw_token)
        await self.audit.log_auth_event(
            user_id=user.id,
            event_name="AUTH_PASSWORD_RESET_REQUESTED",
            details={"email_delivery_status": delivery.status},
            ip_address=ip_address,
            user_agent=user_agent,
        )
        return delivery

    async def reset_password(
        self,
        raw_token: str,
        new_password: str,
        confirm_password: str,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
    ) -> UserModel:
        if new_password != confirm_password:
            raise ValidationException("Passwords do not match.")

        token_hash = TokenService.hash_opaque_token(raw_token.strip())
        res = await self.session.execute(
            select(PasswordResetTokenModel).where(
                PasswordResetTokenModel.token_hash == token_hash
            )
        )
        record = res.scalar_one_or_none()
        now = datetime.now(timezone.utc)

        if not record or record.used_at is not None:
            raise BadRequestException("Password reset link is invalid or has already been used.")
        exp = _as_utc(record.expires_at)
        if exp is None or exp <= now:
            raise BadRequestException("Password reset link has expired. Please request a new one.")

        user = await self._get_user_by_id(record.user_id)
        if not user or not user.is_active:
            raise BadRequestException("Password reset link is invalid.")

        validate_password_strength(new_password, email=user.email)

        record.used_at = now
        user.password_hash = hash_password(new_password)
        user.password_changed_at = now
        user.failed_login_attempts = 0
        user.locked_until = None
        self.session.add(record)
        self.session.add(user)
        await self.session.flush()

        # Invalidate ALL active sessions after password reset
        await self._revoke_all_sessions(user.id)

        await self.audit.log_auth_event(
            user_id=user.id,
            event_name="AUTH_PASSWORD_RESET_COMPLETED",
            ip_address=ip_address,
            user_agent=user_agent,
        )
        return user

    async def change_password(
        self,
        user_id: uuid.UUID,
        current_password: str,
        new_password: str,
        confirm_password: str,
        current_session_id: Optional[uuid.UUID] = None,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
    ) -> None:
        if new_password != confirm_password:
            raise ValidationException("New passwords do not match.")

        user = await self._get_user_by_id(user_id)
        if not user or not user.is_active:
            raise NotFoundException("User", str(user_id))

        if not verify_password(current_password, user.password_hash):
            raise AuthenticationException("Current password is incorrect.")

        validate_password_strength(new_password, email=user.email)

        now = datetime.now(timezone.utc)
        user.password_hash = hash_password(new_password)
        user.password_changed_at = now
        self.session.add(user)
        await self.session.flush()

        # Revoke all other sessions
        await self._revoke_all_sessions(user.id, exclude_session_id=current_session_id)

        await self.audit.log_auth_event(
            user_id=user.id,
            event_name="AUTH_PASSWORD_CHANGED",
            ip_address=ip_address,
            user_agent=user_agent,
        )

    # ------------------------------------------------------------------
    # Sessions Management
    # ------------------------------------------------------------------
    async def list_sessions(
        self,
        user_id: uuid.UUID,
        current_session_id: Optional[uuid.UUID] = None,
    ) -> List[Dict[str, Any]]:
        now = datetime.now(timezone.utc)
        stmt = (
            select(UserSessionModel)
            .where(UserSessionModel.user_id == user_id)
            .order_by(UserSessionModel.last_used_at.desc())
            .limit(50)
        )
        res = await self.session.execute(stmt)
        rows = res.scalars().all()
        items = []
        for s in rows:
            exp = _as_utc(s.expires_at)
            is_active = s.revoked_at is None and exp is not None and exp > now
            items.append({
                "id": s.id,
                "ip_address": s.ip_address,
                "user_agent": s.user_agent,
                "created_at": s.created_at,
                "last_used_at": s.last_used_at,
                "expires_at": s.expires_at,
                "revoked_at": s.revoked_at,
                "is_current": current_session_id is not None and s.id == current_session_id,
                "is_active": is_active,
            })
        return items

    async def revoke_user_session(
        self,
        user_id: uuid.UUID,
        session_id: uuid.UUID,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
    ) -> bool:
        res = await self.session.execute(
            select(UserSessionModel).where(
                UserSessionModel.id == session_id,
                UserSessionModel.user_id == user_id,
            )
        )
        target = res.scalar_one_or_none()
        if not target:
            raise NotFoundException("Session", str(session_id))
        if target.revoked_at is None:
            target.revoked_at = datetime.now(timezone.utc)
            self.session.add(target)
            await self.session.flush()
            await self.audit.log_auth_event(
                user_id=user_id,
                event_name="AUTH_SESSION_REVOKED",
                token_id=str(session_id),
                ip_address=ip_address,
                user_agent=user_agent,
            )
        return True

    # ------------------------------------------------------------------
    # Data Export & Permanent Account Deletion
    # ------------------------------------------------------------------
    async def export_account_data(self, user_id: uuid.UUID) -> Dict[str, Any]:
        user = await self._get_user_by_id(user_id)
        if not user:
            raise NotFoundException("User", str(user_id))

        async def _rows(model):
            res = await self.session.execute(select(model).where(model.user_id == user_id))
            return list(res.scalars().all())

        profile = (await _rows(ProfileModel))[0] if await _rows(ProfileModel) else None
        resumes = await _rows(ResumeModel)
        skills = await _rows(SkillModel)
        projects = await _rows(ProjectModel)
        education = await _rows(EducationModel)
        experience = await _rows(ExperienceModel)
        certifications = await _rows(CertificationModel)
        matches = await _rows(MatchResultModel)
        tailored = await _rows(TailoredResumeModel)
        applications = await _rows(ApplicationModel)
        drafts = await _rows(ApplicationDraftModel)
        preps = await _rows(InterviewPreparationModel)
        mocks = await _rows(MockInterviewModel)
        recruiters = await _rows(RecruiterModel)
        reports = await _rows(ReportModel)
        audit_logs = await _rows(AuditLogModel)

        return {
            "exported_at": datetime.now(timezone.utc).isoformat(),
            "account": {
                "id": str(user.id),
                "name": user.name,
                "email": user.email,
                "phone": user.phone,
                "role": user.role,
                "is_verified": user.is_verified,
                "email_verified_at": _serialize_dt(user.email_verified_at),
                "created_at": _serialize_dt(user.created_at),
            },
            "profile": {
                "summary": profile.summary,
                "preferred_roles": profile.preferred_roles,
                "preferred_locations": profile.preferred_locations,
                "years_of_experience": profile.years_of_experience,
            } if profile else None,
            "resumes": [
                {
                    "id": str(r.id),
                    "original_filename": r.original_filename,
                    "file_type": r.file_type,
                    "file_size": r.file_size,
                    "uploaded_at": _serialize_dt(r.uploaded_at),
                }
                for r in resumes
            ],
            "skills": [
                {"name": s.name, "category": s.category, "confidence_score": s.confidence_score}
                for s in skills
            ],
            "projects": [
                {"title": p.title, "description": p.description, "technologies": p.technologies}
                for p in projects
            ],
            "education": [
                {
                    "institution": e.institution,
                    "degree": e.degree,
                    "field_of_study": e.field_of_study,
                    "start_date": e.start_date,
                    "end_date": e.end_date,
                }
                for e in education
            ],
            "experience": [
                {
                    "company": ex.company,
                    "role": ex.role,
                    "description": ex.description,
                    "start_date": ex.start_date,
                    "end_date": ex.end_date,
                }
                for ex in experience
            ],
            "certifications": [
                {"name": c.name, "issuer": c.issuer, "issue_date": c.issue_date}
                for c in certifications
            ],
            "match_results": [
                {
                    "id": str(m.id),
                    "job_id": str(m.job_id),
                    "overall_score": m.overall_score,
                    "strengths": m.strengths,
                    "missing_skills": m.missing_skills,
                    "recommendations": m.recommendations,
                    "generated_at": _serialize_dt(m.generated_at),
                }
                for m in matches
            ],
            "tailored_resumes": [
                {
                    "id": str(t.id),
                    "job_id": str(t.job_id),
                    "title": t.title,
                    "summary": t.summary,
                    "ats_score": t.ats_score,
                    "keyword_coverage": t.keyword_coverage,
                    "created_at": _serialize_dt(t.created_at),
                }
                for t in tailored
            ],
            "applications": [
                {
                    "id": str(a.id),
                    "job_id": str(a.job_id),
                    "status": a.status,
                    "source": a.source,
                    "notes": a.notes,
                    "application_date": _serialize_dt(a.application_date),
                    "created_at": _serialize_dt(a.created_at),
                }
                for a in applications
            ],
            "application_drafts": [
                {
                    "id": str(d.id),
                    "job_id": str(d.job_id),
                    "status": d.status,
                    "readiness_score": d.readiness_score,
                    "notes": d.notes,
                    "created_at": _serialize_dt(d.created_at),
                }
                for d in drafts
            ],
            "interview_preparations": [
                {
                    "id": str(p.id),
                    "role": p.role,
                    "preparation_type": p.preparation_type,
                    "created_at": _serialize_dt(p.created_at),
                }
                for p in preps
            ],
            "mock_interviews": [
                {
                    "id": str(m.id),
                    "role": m.role,
                    "score": m.score,
                    "feedback": m.feedback,
                    "created_at": _serialize_dt(m.created_at),
                }
                for m in mocks
            ],
            "recruiters": [
                {
                    "id": str(r.id),
                    "name": r.name,
                    "company": r.company,
                    "title": r.title,
                    "email": r.email,
                    "linkedin_url": r.linkedin_url,
                    "notes": r.notes,
                }
                for r in recruiters
            ],
            "reports": [
                {
                    "id": str(r.id),
                    "report_type": r.report_type,
                    "title": r.title,
                    "format": r.format,
                    "file_name": r.file_name,
                    "generated_at": _serialize_dt(r.generated_at),
                }
                for r in reports
            ],
            "audit_logs": [
                {
                    "action": l.action,
                    "resource": l.resource,
                    "created_at": _serialize_dt(l.created_at),
                }
                for l in audit_logs
            ],
        }

    async def delete_account(
        self,
        user_id: uuid.UUID,
        password: str,
        confirm_text: str,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
    ) -> None:
        if confirm_text.strip().upper() != "DELETE":
            raise ValidationException("Please type DELETE to confirm permanent account deletion.")

        user = await self._get_user_by_id(user_id)
        if not user:
            raise NotFoundException("User", str(user_id))

        if not verify_password(password, user.password_hash):
            raise AuthenticationException("Password verification failed. Account was not deleted.")

        # 1. Remove physical resume files owned by this user
        res_resume = await self.session.execute(
            select(ResumeModel).where(ResumeModel.user_id == user_id)
        )
        for resume in res_resume.scalars().all():
            try:
                await self.storage.delete_file(resume.file_path)
            except Exception as exc:
                logger.warning(f"Failed deleting resume file during account removal: {type(exc).__name__}")

        # 2. Remove physical report files owned by this user
        res_reports = await self.session.execute(
            select(ReportModel).where(ReportModel.user_id == user_id)
        )
        for report in res_reports.scalars().all():
            try:
                if report.file_path and os.path.isfile(report.file_path):
                    os.remove(report.file_path)
            except Exception as exc:
                logger.warning(f"Failed deleting report file during account removal: {type(exc).__name__}")

        # 3. Revoke active sessions in memory blacklist
        token_blacklist.revoke_all_user_sessions(str(user_id))

        # 4. Delete user record (CASCADE deletes all user-owned records)
        await self.session.delete(user)
        await self.session.flush()

        # Log anonymized deletion event (no email/name/PII retained)
        logger.info("Account permanently deleted and associated records cascaded.")
