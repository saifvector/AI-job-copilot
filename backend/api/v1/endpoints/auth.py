import json
import secrets
import uuid
from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, Depends, Request, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from core.config import settings
from core.dependencies import (
    get_authenticated_session_id,
    get_authenticated_user_id,
    get_db,
    get_storage,
)
from core.exceptions import AuthenticationException, NotFoundException
from core.security.tokens import TokenService, token_blacklist
from core.storage.base import StorageProvider
from models.user import UserModel
from schemas.auth import (
    ActiveSessionItem,
    ActiveSessionsResponse,
    AuthActionResponse,
    AuthUserResponse,
    ChangePasswordRequest,
    DeleteAccountRequest,
    ForgotPasswordRequest,
    LoginRequest,
    RegisterRequest,
    ResendVerificationRequest,
    ResetPasswordRequest,
    VerifyEmailRequest,
)
from schemas.security import (
    RefreshTokenRequest,
    RevokeTokenRequest,
    SessionInfoResponse,
    TokenResponse,
)
from services.auth_service import AuthService

router = APIRouter(prefix="/auth", tags=["Security & Authentication"])


def _client_meta(request: Request) -> tuple[Optional[str], Optional[str]]:
    ip = request.client.host if request.client else None
    ua = request.headers.get("user-agent")
    return ip, ua


def _set_auth_cookies(response: Response, access_token: str, refresh_token: str) -> None:
    secure = settings.effective_cookie_secure
    samesite = settings.COOKIE_SAMESITE
    domain = settings.COOKIE_DOMAIN

    response.set_cookie(
        key=settings.ACCESS_COOKIE_NAME,
        value=access_token,
        httponly=True,
        secure=secure,
        samesite=samesite,
        domain=domain,
        max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        path="/",
    )
    response.set_cookie(
        key=settings.REFRESH_COOKIE_NAME,
        value=refresh_token,
        httponly=True,
        secure=secure,
        samesite=samesite,
        domain=domain,
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 86400,
        path="/",
    )
    # Issue fresh CSRF double-submit token bound to authenticated session
    response.set_cookie(
        key=settings.CSRF_COOKIE_NAME,
        value=secrets.token_hex(32),
        httponly=False,
        secure=secure,
        samesite=samesite,
        domain=domain,
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 86400,
        path="/",
    )


def _clear_auth_cookies(response: Response) -> None:
    domain = settings.COOKIE_DOMAIN
    for key in (settings.ACCESS_COOKIE_NAME, settings.REFRESH_COOKIE_NAME):
        response.delete_cookie(key=key, path="/", domain=domain)


@router.post(
    "/register",
    response_model=AuthActionResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register New Account",
)
async def register_account(
    payload: RegisterRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
    storage: StorageProvider = Depends(get_storage),
) -> AuthActionResponse:
    ip, ua = _client_meta(request)
    service = AuthService(db, storage_provider=storage)
    user, delivery = await service.register(
        name=payload.name,
        email=payload.email,
        password=payload.password,
        confirm_password=payload.confirm_password,
        ip_address=ip,
        user_agent=ua,
    )
    msg = (
        "Account created. Please check your email to verify your address."
        if delivery.sent
        else "Account created. Email verification could not be sent because SMTP is not configured on this server."
    )
    return AuthActionResponse(
        success=True,
        message=msg,
        email_delivery_status=delivery.status,
        user=AuthUserResponse.model_validate(user),
    )


@router.post(
    "/login",
    response_model=AuthActionResponse,
    status_code=status.HTTP_200_OK,
    summary="Sign In with Email & Password",
)
async def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
    storage: StorageProvider = Depends(get_storage),
) -> AuthActionResponse:
    ip, ua = _client_meta(request)
    service = AuthService(db, storage_provider=storage)
    user, access_token, refresh_token, _expires_in, _db_sess = await service.login(
        email=payload.email,
        password=payload.password,
        ip_address=ip,
        user_agent=ua,
    )
    _set_auth_cookies(response, access_token, refresh_token)
    return AuthActionResponse(
        success=True,
        message="Signed in successfully.",
        user=AuthUserResponse.model_validate(user),
    )


@router.post(
    "/token",
    response_model=TokenResponse,
    status_code=status.HTTP_200_OK,
    summary="Issue Token Pair (Email & Password Required)",
)
async def login_for_access_token(
    payload: LoginRequest,
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
    storage: StorageProvider = Depends(get_storage),
) -> TokenResponse:
    ip, ua = _client_meta(request)
    service = AuthService(db, storage_provider=storage)
    user, access_token, refresh_token, expires_in, _db_sess = await service.login(
        email=payload.email,
        password=payload.password,
        ip_address=ip,
        user_agent=ua,
    )
    _set_auth_cookies(response, access_token, refresh_token)
    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        token_type="bearer",
        expires_in=expires_in,
        user_id=user.id,
    )


@router.post(
    "/refresh",
    response_model=AuthActionResponse,
    status_code=status.HTTP_200_OK,
    summary="Rotate Refresh Session",
)
async def refresh_access_token(
    request: Request,
    response: Response,
    payload: Optional[RefreshTokenRequest] = None,
    db: AsyncSession = Depends(get_db),
    storage: StorageProvider = Depends(get_storage),
) -> AuthActionResponse:
    raw_refresh = request.cookies.get(settings.REFRESH_COOKIE_NAME)
    if not raw_refresh and payload and payload.refresh_token:
        raw_refresh = payload.refresh_token
    if not raw_refresh:
        raise AuthenticationException("Refresh session cookie missing.")

    ip, ua = _client_meta(request)
    service = AuthService(db, storage_provider=storage)
    user, new_access, new_refresh, _expires_in, _new_sess = await service.refresh_session(
        raw_refresh_token=raw_refresh,
        ip_address=ip,
        user_agent=ua,
    )
    _set_auth_cookies(response, new_access, new_refresh)
    return AuthActionResponse(
        success=True,
        message="Session refreshed.",
        user=AuthUserResponse.model_validate(user),
    )


@router.post(
    "/logout",
    response_model=AuthActionResponse,
    status_code=status.HTTP_200_OK,
    summary="Sign Out Current Session",
)
async def logout(
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
    storage: StorageProvider = Depends(get_storage),
) -> AuthActionResponse:
    ip, ua = _client_meta(request)
    raw_refresh = request.cookies.get(settings.REFRESH_COOKIE_NAME)
    sid = None
    uid = None

    access_cookie = request.cookies.get(settings.ACCESS_COOKIE_NAME)
    auth_header = request.headers.get("Authorization", "")
    raw_access = access_cookie or (auth_header[7:].strip() if auth_header.startswith("Bearer ") else None)
    if raw_access:
        try:
            claims = TokenService.verify_token(raw_access, expected_type="access")
            uid = uuid.UUID(claims["sub"]) if claims.get("sub") else None
            sid = uuid.UUID(claims["sid"]) if claims.get("sid") else None
            TokenService.revoke_token(raw_access)
        except Exception:
            pass

    service = AuthService(db, storage_provider=storage)
    await service.logout(
        user_id=uid,
        session_id=sid,
        raw_refresh_token=raw_refresh,
        ip_address=ip,
        user_agent=ua,
    )
    _clear_auth_cookies(response)
    return AuthActionResponse(success=True, message="Signed out successfully.")


@router.post(
    "/logout-all",
    response_model=AuthActionResponse,
    status_code=status.HTTP_200_OK,
    summary="Sign Out From All Devices",
)
async def logout_all(
    request: Request,
    response: Response,
    user_id: uuid.UUID = Depends(get_authenticated_user_id),
    db: AsyncSession = Depends(get_db),
    storage: StorageProvider = Depends(get_storage),
) -> AuthActionResponse:
    ip, ua = _client_meta(request)
    service = AuthService(db, storage_provider=storage)
    await service.logout_all(user_id=user_id, ip_address=ip, user_agent=ua)
    _clear_auth_cookies(response)
    return AuthActionResponse(success=True, message="All active sessions have been revoked.")


@router.post(
    "/revoke",
    status_code=status.HTTP_200_OK,
    summary="Revoke Token or Terminate Session",
)
async def revoke_token(
    payload: RevokeTokenRequest,
    request: Request,
    response: Response,
    user_id: uuid.UUID = Depends(get_authenticated_user_id),
    session_id: Optional[uuid.UUID] = Depends(get_authenticated_session_id),
    db: AsyncSession = Depends(get_db),
    storage: StorageProvider = Depends(get_storage),
):
    ip, ua = _client_meta(request)
    token_to_revoke = payload.token
    if not token_to_revoke:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token_to_revoke = auth_header[7:].strip()
        else:
            token_to_revoke = request.cookies.get(settings.ACCESS_COOKIE_NAME)

    if token_to_revoke:
        TokenService.revoke_token(token_to_revoke)

    service = AuthService(db, storage_provider=storage)
    if payload.revoke_all_sessions:
        await service.logout_all(user_id=user_id, ip_address=ip, user_agent=ua)
        _clear_auth_cookies(response)
    elif session_id:
        await service.revoke_user_session(user_id=user_id, session_id=session_id, ip_address=ip, user_agent=ua)
        _clear_auth_cookies(response)

    return {"success": True, "message": "Token / session revoked successfully."}


@router.get(
    "/me",
    response_model=AuthUserResponse,
    status_code=status.HTTP_200_OK,
    summary="Get Authenticated User Account",
)
async def get_me(
    user_id: uuid.UUID = Depends(get_authenticated_user_id),
    db: AsyncSession = Depends(get_db),
) -> AuthUserResponse:
    from sqlalchemy import select
    res = await db.execute(select(UserModel).where(UserModel.id == user_id))
    user = res.scalar_one_or_none()
    if not user or not user.is_active:
        raise AuthenticationException("Authenticated account no longer exists or is inactive.")
    return AuthUserResponse.model_validate(user)


@router.get(
    "/session",
    response_model=SessionInfoResponse,
    status_code=status.HTTP_200_OK,
    summary="Inspect Active Session",
)
async def get_current_session(
    request: Request,
    user_id: uuid.UUID = Depends(get_authenticated_user_id),
    db: AsyncSession = Depends(get_db),
) -> SessionInfoResponse:
    auth_header = request.headers.get("Authorization", "")
    raw_token = (
        auth_header[7:].strip()
        if auth_header.startswith("Bearer ")
        else request.cookies.get(settings.ACCESS_COOKIE_NAME)
    )
    if not raw_token:
        raise AuthenticationException("No active session token found.")

    claims = TokenService.verify_token(raw_token, expected_type="access")
    from sqlalchemy import select
    res = await db.execute(select(UserModel).where(UserModel.id == user_id))
    user = res.scalar_one_or_none()
    return SessionInfoResponse(
        user_id=user_id,
        email=user.email if user else None,
        role=claims.get("role", "candidate"),
        token_id=claims.get("jti", ""),
        issued_at=datetime.fromtimestamp(claims["iat"], tz=timezone.utc),
        expires_at=datetime.fromtimestamp(claims["exp"], tz=timezone.utc),
        is_revoked=False,
    )


@router.post(
    "/verify-email",
    response_model=AuthActionResponse,
    status_code=status.HTTP_200_OK,
    summary="Verify Email Address",
)
async def verify_email(
    payload: VerifyEmailRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
    storage: StorageProvider = Depends(get_storage),
) -> AuthActionResponse:
    ip, ua = _client_meta(request)
    service = AuthService(db, storage_provider=storage)
    user = await service.verify_email(payload.token, ip_address=ip, user_agent=ua)
    return AuthActionResponse(
        success=True,
        message="Your email address has been verified.",
        user=AuthUserResponse.model_validate(user),
    )


@router.post(
    "/resend-verification",
    response_model=AuthActionResponse,
    status_code=status.HTTP_200_OK,
    summary="Resend Verification Email",
)
async def resend_verification(
    payload: ResendVerificationRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
    storage: StorageProvider = Depends(get_storage),
) -> AuthActionResponse:
    ip, ua = _client_meta(request)
    service = AuthService(db, storage_provider=storage)
    delivery = await service.resend_verification(payload.email, ip_address=ip, user_agent=ua)
    # Generic response prevents email enumeration
    return AuthActionResponse(
        success=True,
        message="If an unverified account matches that email, a verification link has been sent.",
        email_delivery_status=delivery.status if delivery else None,
    )


@router.post(
    "/forgot-password",
    response_model=AuthActionResponse,
    status_code=status.HTTP_200_OK,
    summary="Request Password Reset Link",
)
async def forgot_password(
    payload: ForgotPasswordRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
    storage: StorageProvider = Depends(get_storage),
) -> AuthActionResponse:
    ip, ua = _client_meta(request)
    service = AuthService(db, storage_provider=storage)
    delivery = await service.forgot_password(payload.email, ip_address=ip, user_agent=ua)
    return AuthActionResponse(
        success=True,
        message="If an active account matches that email, a password reset link has been sent.",
        email_delivery_status=delivery.status if delivery else None,
    )


@router.post(
    "/reset-password",
    response_model=AuthActionResponse,
    status_code=status.HTTP_200_OK,
    summary="Reset Password with Single-Use Token",
)
async def reset_password(
    payload: ResetPasswordRequest,
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
    storage: StorageProvider = Depends(get_storage),
) -> AuthActionResponse:
    ip, ua = _client_meta(request)
    service = AuthService(db, storage_provider=storage)
    await service.reset_password(
        raw_token=payload.token,
        new_password=payload.new_password,
        confirm_password=payload.confirm_password,
        ip_address=ip,
        user_agent=ua,
    )
    _clear_auth_cookies(response)
    return AuthActionResponse(
        success=True,
        message="Password reset successfully. Please sign in with your new password.",
    )


@router.post(
    "/change-password",
    response_model=AuthActionResponse,
    status_code=status.HTTP_200_OK,
    summary="Change Password (Authenticated)",
)
async def change_password(
    payload: ChangePasswordRequest,
    request: Request,
    user_id: uuid.UUID = Depends(get_authenticated_user_id),
    session_id: Optional[uuid.UUID] = Depends(get_authenticated_session_id),
    db: AsyncSession = Depends(get_db),
    storage: StorageProvider = Depends(get_storage),
) -> AuthActionResponse:
    ip, ua = _client_meta(request)
    service = AuthService(db, storage_provider=storage)
    await service.change_password(
        user_id=user_id,
        current_password=payload.current_password,
        new_password=payload.new_password,
        confirm_password=payload.confirm_password,
        current_session_id=session_id,
        ip_address=ip,
        user_agent=ua,
    )
    return AuthActionResponse(
        success=True,
        message="Password updated successfully. Other active sessions were signed out.",
    )


@router.get(
    "/sessions",
    response_model=ActiveSessionsResponse,
    status_code=status.HTTP_200_OK,
    summary="List Active & Recent Sessions",
)
async def list_sessions(
    user_id: uuid.UUID = Depends(get_authenticated_user_id),
    session_id: Optional[uuid.UUID] = Depends(get_authenticated_session_id),
    db: AsyncSession = Depends(get_db),
    storage: StorageProvider = Depends(get_storage),
) -> ActiveSessionsResponse:
    service = AuthService(db, storage_provider=storage)
    items = await service.list_sessions(user_id=user_id, current_session_id=session_id)
    parsed = [ActiveSessionItem(**item) for item in items]
    return ActiveSessionsResponse(
        sessions=parsed,
        total_active=sum(1 for s in parsed if s.is_active),
    )


@router.delete(
    "/sessions/{target_session_id}",
    response_model=AuthActionResponse,
    status_code=status.HTTP_200_OK,
    summary="Revoke Specific Session",
)
async def revoke_session(
    target_session_id: uuid.UUID,
    request: Request,
    response: Response,
    user_id: uuid.UUID = Depends(get_authenticated_user_id),
    current_session_id: Optional[uuid.UUID] = Depends(get_authenticated_session_id),
    db: AsyncSession = Depends(get_db),
    storage: StorageProvider = Depends(get_storage),
) -> AuthActionResponse:
    ip, ua = _client_meta(request)
    service = AuthService(db, storage_provider=storage)
    await service.revoke_user_session(
        user_id=user_id,
        session_id=target_session_id,
        ip_address=ip,
        user_agent=ua,
    )
    if current_session_id == target_session_id:
        _clear_auth_cookies(response)
    return AuthActionResponse(success=True, message="Session revoked successfully.")


@router.get(
    "/export",
    summary="Export Authenticated User Account Data (JSON)",
)
async def export_account_data(
    user_id: uuid.UUID = Depends(get_authenticated_user_id),
    db: AsyncSession = Depends(get_db),
    storage: StorageProvider = Depends(get_storage),
) -> Response:
    service = AuthService(db, storage_provider=storage)
    archive = await service.export_account_data(user_id=user_id)
    body = json.dumps(archive, indent=2, default=str)
    filename = f"meridian-account-export-{str(user_id)[:8]}.json"
    return Response(
        content=body,
        media_type="application/json; charset=utf-8",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
            "Cache-Control": "no-store, private",
        },
    )


@router.delete(
    "/account",
    response_model=AuthActionResponse,
    status_code=status.HTTP_200_OK,
    summary="Permanently Delete Account & Associated Data",
)
async def delete_account(
    payload: DeleteAccountRequest,
    request: Request,
    response: Response,
    user_id: uuid.UUID = Depends(get_authenticated_user_id),
    db: AsyncSession = Depends(get_db),
    storage: StorageProvider = Depends(get_storage),
) -> AuthActionResponse:
    ip, ua = _client_meta(request)
    service = AuthService(db, storage_provider=storage)
    await service.delete_account(
        user_id=user_id,
        password=payload.password,
        confirm_text=payload.confirm_text,
        ip_address=ip,
        user_agent=ua,
    )
    _clear_auth_cookies(response)
    return AuthActionResponse(
        success=True,
        message="Your account and associated personal data have been permanently deleted.",
    )
