import hmac
import secrets
from typing import Set
from fastapi import Request, Response
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from core.config import settings
from core.logging import get_logger

logger = get_logger("security.csrf")

SAFE_METHODS: Set[str] = {"GET", "HEAD", "OPTIONS"}
CSRF_COOKIE_NAME = settings.CSRF_COOKIE_NAME
CSRF_HEADER_NAME = "x-csrf-token"

# Pre-auth endpoints that accept credentials/tokens before a session cookie exists.
# They still receive Origin verification when an Origin header is present.
CSRF_EXEMPT_PREAUTH_PATHS: Set[str] = {
    "/api/v1/auth/register",
    "/api/v1/auth/login",
    "/api/v1/auth/token",
    "/api/v1/auth/forgot-password",
    "/api/v1/auth/reset-password",
    "/api/v1/auth/verify-email",
    "/api/v1/auth/resend-verification",
}


def _csrf_error(message: str) -> JSONResponse:
    return JSONResponse(
        status_code=403,
        content={
            "success": False,
            "error": {
                "code": "CSRF_VALIDATION_FAILED",
                "message": message,
                "category": "Authentication",
                "details": {},
            },
        },
    )


class CSRFProtectionMiddleware(BaseHTTPMiddleware):
    """
    Defense-in-depth CSRF protection:
    1. Issues a readable `csrftoken` cookie on safe requests if missing.
    2. Exempts stateless Bearer / X-API-Key programmatic calls and /api/public/*.
    3. On mutating requests carrying auth cookies, strictly requires BOTH:
       - Matching X-CSRF-Token header == csrftoken cookie (timing-safe compare), AND
       - Allowed Origin header when Origin is sent by a browser.
    4. On pre-auth mutations with an Origin header, validates Origin against CORS_ORIGINS.
    """

    def _allowed_origins(self) -> Set[str]:
        return {str(o).rstrip("/") for o in settings.CORS_ORIGINS}

    def _set_csrf_cookie(self, response: Response) -> None:
        token = secrets.token_hex(32)
        response.set_cookie(
            key=CSRF_COOKIE_NAME,
            value=token,
            httponly=False,  # Readable by frontend JS to echo in X-CSRF-Token
            samesite=settings.COOKIE_SAMESITE,
            secure=settings.effective_cookie_secure,
            domain=settings.COOKIE_DOMAIN,
            path="/",
        )

    async def dispatch(self, request: Request, call_next: RequestResponseEndpoint) -> Response:
        if request.method in SAFE_METHODS:
            response = await call_next(request)
            if CSRF_COOKIE_NAME not in request.cookies:
                self._set_csrf_cookie(response)
            return response

        auth_header = request.headers.get("Authorization", "")
        api_key_header = request.headers.get("X-API-Key", "")
        path = request.url.path

        # Stateless Bearer/API-key requests are not vulnerable to ambient cookie CSRF
        if auth_header.startswith("Bearer ") or api_key_header or path.startswith("/api/public/"):
            return await call_next(request)

        # Verify browser Origin header against configured CORS_ORIGINS if present
        origin = request.headers.get("Origin")
        if origin and origin.rstrip("/") not in self._allowed_origins():
            logger.warning(f"Rejected cross-origin mutating request from disallowed origin on {path}")
            return _csrf_error("Cross-origin request rejected.")

        # Pre-auth endpoints do not yet rely on session cookies
        if path in CSRF_EXEMPT_PREAUTH_PATHS:
            return await call_next(request)

        has_session_cookie = (
            settings.ACCESS_COOKIE_NAME in request.cookies
            or settings.REFRESH_COOKIE_NAME in request.cookies
        )
        cookie_token = request.cookies.get(CSRF_COOKIE_NAME)
        header_token = request.headers.get(CSRF_HEADER_NAME) or request.headers.get("X-CSRF-Token")

        if has_session_cookie:
            if not cookie_token or not header_token:
                logger.warning(f"Missing CSRF token on cookie-authenticated mutation {path}")
                return _csrf_error("CSRF token missing.")
            if not hmac.compare_digest(cookie_token, header_token):
                logger.warning(f"CSRF token mismatch on {path}")
                return _csrf_error("CSRF token verification failed.")
        elif cookie_token and header_token:
            if not hmac.compare_digest(cookie_token, header_token):
                logger.warning(f"CSRF token mismatch on {path}")
                return _csrf_error("CSRF token verification failed.")
        elif cookie_token and not header_token:
            logger.warning(f"Missing CSRF header on cookie request to {path}")
            return _csrf_error("Missing CSRF token header.")

        return await call_next(request)
