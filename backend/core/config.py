import os
from functools import lru_cache
from typing import List, Literal, Optional, Union
from pydantic import AnyHttpUrl, Field, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """
    Core application configuration and environment settings.
    Loads values from environment variables or .env file.
    """
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    # Core App Meta
    PROJECT_NAME: str = "AI Job Copilot API"
    VERSION: str = "0.1.0"
    API_V1_STR: str = "/api/v1"
    ENVIRONMENT: Literal["development", "staging", "production", "test"] = "development"
    DEBUG: bool = True
    PORT: int = 8000
    HOST: str = "0.0.0.0"

    # Security
    SECRET_KEY: str = Field(
        default="development-insecure-secret-key-at-least-32-chars-long",
        description="Secret key for cryptographical signatures (must be overridden in production)"
    )
    ALLOWED_HOSTS: List[str] = ["*"]
    CORS_ORIGINS: List[Union[str, AnyHttpUrl]] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]

    # Authentication & Session Cookies
    ACCESS_COOKIE_NAME: str = "ajc_access_token"
    REFRESH_COOKIE_NAME: str = "ajc_refresh_token"
    CSRF_COOKIE_NAME: str = "csrftoken"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 15
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    COOKIE_SECURE: Optional[bool] = Field(
        default=None,
        description="Force Secure cookie flag. Defaults to True in production/staging, False in dev/test."
    )
    COOKIE_SAMESITE: Literal["lax", "strict", "none"] = "lax"
    COOKIE_DOMAIN: Optional[str] = None
    EMAIL_VERIFICATION_EXPIRE_HOURS: int = 24
    PASSWORD_RESET_EXPIRE_MINUTES: int = 30
    LOGIN_LOCKOUT_THRESHOLD: int = 5
    LOGIN_LOCKOUT_MINUTES: int = 15
    AUTH_RATE_LIMIT_PER_MINUTE: int = 15
    REQUIRE_VERIFIED_EMAIL_FOR_LOGIN: bool = False

    # Outbound Email (SMTP) for real verification & password reset links
    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_USE_TLS: bool = True
    SMTP_USE_SSL: bool = False
    EMAIL_FROM: str = "noreply@localhost"
    FRONTEND_URL: str = "http://localhost:3000"

    # Serverless / Vercel Runtime Configuration
    DISABLE_BACKGROUND_SCHEDULER: bool = False
    CRON_SECRET: str = ""
    BLOB_READ_WRITE_TOKEN: str = ""
    BLOB_ACCESS_MODE: Literal["private", "public"] = "private"

    @property
    def is_serverless(self) -> bool:
        return bool(os.getenv("VERCEL") or os.getenv("AWS_LAMBDA_FUNCTION_NAME"))

    @property
    def effective_cookie_secure(self) -> bool:
        if self.COOKIE_SECURE is not None:
            return self.COOKIE_SECURE
        return self.ENVIRONMENT in ("production", "staging")

    @property
    def smtp_configured(self) -> bool:
        return bool(self.SMTP_HOST and self.EMAIL_FROM)

    @model_validator(mode="after")
    def validate_production_security(self) -> "Settings":
        if self.ENVIRONMENT == "production":
            insecure_markers = ("development-insecure", "change-me", "supersecret")
            if len(self.SECRET_KEY) < 32 or any(m in self.SECRET_KEY.lower() for m in insecure_markers):
                raise ValueError(
                    "SECRET_KEY must be a strong, unique secret (>= 32 chars) in production."
                )
        return self

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def assemble_cors_origins(cls, v: Union[str, List[str]]) -> List[str]:
        if isinstance(v, str) and not v.startswith("["):
            return [i.strip() for i in v.split(",") if i.strip()]
        elif isinstance(v, (list, str)):
            return v
        return ["http://localhost:3000"]

    # Database
    DATABASE_URL: str = Field(
        default="postgresql+asyncpg://postgres:postgres@localhost:5432/job_copilot_dev",
        description="Async PostgreSQL connection URL"
    )
    DATABASE_ECHO: bool = False
    DATABASE_POOL_SIZE: int = 10
    DATABASE_MAX_OVERFLOW: int = 20
    DATABASE_TIMEOUT: int = 30

    # Logging
    LOG_LEVEL: Literal["DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"] = "INFO"
    LOG_FORMAT: Literal["console", "json"] = "console"

    # AI Model Strategy (Gemini Intelligence Engine)
    GEMINI_API_KEY: str = Field(
        default="",
        description="Google Gemini API Key for Resume Intelligence Engine"
    )
    GEMINI_PRIMARY_MODEL: str = Field(
        default="gemini-2.5-pro",
        description="Primary model for resume parsing"
    )
    GEMINI_FALLBACK_MODEL: str = Field(
        default="gemini-2.5-flash",
        description="Fallback model for resume parsing"
    )
    AI_REQUEST_TIMEOUT: int = Field(
        default=45,
        description="Timeout in seconds for AI inference requests"
    )

    # Matching Engine Weights (Phase 5 Default Weights: Skills 50%, Experience 20%, Role 15%, Location 10%, Education 5%)
    MATCH_WEIGHT_SKILLS: float = Field(
        default=0.50,
        description="Weight for skill match score (0.0 to 1.0)"
    )
    MATCH_WEIGHT_EXPERIENCE: float = Field(
        default=0.20,
        description="Weight for experience alignment score (0.0 to 1.0)"
    )
    MATCH_WEIGHT_ROLE: float = Field(
        default=0.15,
        description="Weight for role title alignment score (0.0 to 1.0)"
    )
    MATCH_WEIGHT_LOCATION: float = Field(
        default=0.10,
        description="Weight for location alignment score (0.0 to 1.0)"
    )
    MATCH_WEIGHT_EDUCATION: float = Field(
        default=0.05,
        description="Weight for education alignment score (0.0 to 1.0)"
    )
    MATCH_MIN_SCORE_THRESHOLD: float = Field(
        default=0.0,
        description="Minimum score threshold for matching results filtering"
    )

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT == "production"

    @property
    def is_development(self) -> bool:
        return self.ENVIRONMENT == "development"


@lru_cache()
def get_settings() -> Settings:
    """Cached settings singleton."""
    return Settings()


settings = get_settings()
