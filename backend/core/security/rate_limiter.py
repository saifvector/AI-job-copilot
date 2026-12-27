import hashlib
import os
import time
from collections import defaultdict
from typing import Dict, List, Optional, Tuple
from fastapi import Request, Response
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from core.logging import get_logger

logger = get_logger("security.rate_limiter")


class SlidingWindowRateLimiter:
    """
    Sliding window log rate limiter.
    Provides sub-second accuracy and automatic memory pruning.
    NOTE: In-memory per-process store. Use Redis-backed limiting when running
    multiple backend replicas/workers.
    """
    def __init__(self, default_limit: int = 120, window_seconds: int = 60):
        self.default_limit = default_limit
        self.window_seconds = window_seconds
        self._history: Dict[str, List[float]] = defaultdict(list)

    def is_allowed(
        self,
        key: str,
        limit: Optional[int] = None,
        window: Optional[int] = None,
    ) -> Tuple[bool, int, int]:
        now = time.time()
        max_requests = limit or self.default_limit
        win = window or self.window_seconds
        cutoff = now - win

        timestamps = [t for t in self._history[key] if t > cutoff]
        if timestamps:
            self._history[key] = timestamps
        else:
            self._history.pop(key, None)

        current_count = len(timestamps)
        remaining = max(0, max_requests - current_count)
        reset_in = int(win - (now - timestamps[0])) if timestamps else win

        if current_count >= max_requests:
            return False, 0, max(1, reset_in)

        self._history[key].append(now)
        return True, remaining - 1, max(1, reset_in)

    def reset(self, key: str) -> None:
        self._history.pop(key, None)


# Global rate limiter instance
global_rate_limiter = SlidingWindowRateLimiter(default_limit=180, window_seconds=60)
# Dedicated auth limiter (stricter, never bypassed by spoofed headers)
auth_rate_limiter = SlidingWindowRateLimiter(default_limit=15, window_seconds=60)

STRICT_AUTH_PATHS = {
    "/api/v1/auth/login",
    "/api/v1/auth/token",
    "/api/v1/auth/register",
    "/api/v1/auth/forgot-password",
    "/api/v1/auth/reset-password",
    "/api/v1/auth/verify-email",
    "/api/v1/auth/resend-verification",
}


class RateLimitMiddleware(BaseHTTPMiddleware):
    """
    Enforces per-IP rate limits (never trusting client-supplied X-User-Id headers)
    and sets standard HTTP rate limit headers.
    """
    EXEMPT_PATHS = {
        "/health",
        "/health/database",
        "/health/cache",
        "/health/ai",
        "/metrics",
        "/docs",
        "/redoc",
        "/openapi.json",
    }

    async def dispatch(self, request: Request, call_next: RequestResponseEndpoint) -> Response:
        path = request.url.path
        if path in self.EXEMPT_PATHS:
            return await call_next(request)

        from core.config import settings

        client_ip = request.client.host if request.client else "unknown"
        # Distinguish authenticated session cookie hash prefix without trusting X-User-Id
        access_cookie = request.cookies.get(settings.ACCESS_COOKIE_NAME)
        if access_cookie and path not in STRICT_AUTH_PATHS:
            cookie_sig = hashlib.sha256(access_cookie.encode("utf-8")).hexdigest()[:16]
            client_key = f"sess:{cookie_sig}:{client_ip}"
        else:
            client_key = f"ip:{client_ip}"

        is_test = settings.ENVIRONMENT == "test" or "PYTEST_CURRENT_TEST" in os.environ

        if path in STRICT_AUTH_PATHS:
            limit = 1000 if is_test else settings.AUTH_RATE_LIMIT_PER_MINUTE
            allowed, remaining, reset_seconds = auth_rate_limiter.is_allowed(
                f"auth:{client_ip}:{path}", limit=limit, window=60
            )
        elif "/generate" in path or "/orchestrate" in path:
            limit = 10000 if is_test else 30
            allowed, remaining, reset_seconds = global_rate_limiter.is_allowed(
                f"ai:{client_key}", limit=limit, window=60
            )
        else:
            limit = 10000 if is_test else 180
            allowed, remaining, reset_seconds = global_rate_limiter.is_allowed(
                client_key, limit=limit, window=60
            )

        if not allowed:
            logger.warning(f"Rate limit exceeded on {path}")
            return JSONResponse(
                status_code=429,
                headers={"Retry-After": str(reset_seconds)},
                content={
                    "success": False,
                    "error": {
                        "code": "RATE_LIMIT_EXCEEDED",
                        "message": f"Too many requests. Please wait {reset_seconds}s before retrying.",
                        "category": "Authentication",
                        "details": {"retry_after_seconds": reset_seconds},
                    },
                },
            )

        response = await call_next(request)
        response.headers["X-RateLimit-Limit"] = str(limit)
        response.headers["X-RateLimit-Remaining"] = str(remaining)
        response.headers["X-RateLimit-Reset"] = str(reset_seconds)
        return response
