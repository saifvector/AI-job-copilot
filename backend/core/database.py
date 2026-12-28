import os
import time
from typing import AsyncGenerator, Dict, Any
from sqlalchemy import text
from sqlalchemy.pool import NullPool
from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from core.config import settings
from core.logging import get_logger

logger = get_logger(__name__)

# Prefer explicit DATABASE_URL env var; fall back to Vercel/Supabase Marketplace vars
raw_db_url = (
    os.getenv("DATABASE_URL")
    or os.getenv("POSTGRES_URL_NON_POOLING")
    or os.getenv("POSTGRES_URL")
    or settings.DATABASE_URL
)

# Ensure URL uses asyncpg for PostgreSQL
db_url = raw_db_url
if db_url.startswith("postgresql://"):
    db_url = db_url.replace("postgresql://", "postgresql+asyncpg://", 1)
elif db_url.startswith("postgres://"):
    db_url = db_url.replace("postgres://", "postgresql+asyncpg://", 1)

# Normalize query parameters incompatible with asyncpg (Prisma schema, sslmode, supa pooler tags)
if "?" in db_url:
    import urllib.parse
    parsed = urllib.parse.urlparse(db_url)
    query_params = urllib.parse.parse_qs(parsed.query)
    query_params.pop("schema", None)
    query_params.pop("supa", None)
    query_params.pop("channel_binding", None)
    if "sslmode" in query_params:
        sslmode = query_params.pop("sslmode")[0]
        if sslmode in ("require", "verify-ca", "verify-full") and "ssl" not in query_params:
            query_params["ssl"] = ["require"]
    new_query = urllib.parse.urlencode(query_params, doseq=True)
    db_url = urllib.parse.urlunparse(parsed._replace(query=new_query))

# Configure engine arguments
engine_kwargs: Dict[str, Any] = {
    "echo": settings.DATABASE_ECHO,
    "future": True,
}

# Disable asyncpg prepared statement cache when using Supabase PgBouncer transaction pooler
if "pooler.supabase.com" in db_url or ":6543/" in db_url:
    engine_kwargs["connect_args"] = {"statement_cache_size": 0}

# Connection pool settings: use NullPool in serverless (Vercel/Lambda) to avoid exhausting Postgres connections
if "sqlite" not in db_url:
    if settings.is_serverless:
        engine_kwargs["poolclass"] = NullPool
    else:
        engine_kwargs.update({
            "pool_size": settings.DATABASE_POOL_SIZE,
            "max_overflow": settings.DATABASE_MAX_OVERFLOW,
            "pool_pre_ping": True,
            "pool_recycle": 1800,
        })
elif settings.is_serverless:
    logger.warning(
        "SQLite DATABASE_URL detected in a serverless environment; "
        "data will NOT persist across invocations. Configure PostgreSQL (DATABASE_URL)."
    )

engine: AsyncEngine = create_async_engine(db_url, **engine_kwargs)

AsyncSessionFactory = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    autoflush=False,
    autocommit=False,
    expire_on_commit=False,
)


async def _ensure_auth_columns(conn) -> None:
    """
    Safely add authentication columns to an existing `users` table if missing.
    Preserves all existing rows and quarantines legacy password-less accounts
    (is_active=FALSE) so they cannot be claimed by newly registered users.
    """
    dialect = conn.dialect.name
    columns_to_add = [
        ("password_hash", "VARCHAR(512)"),
        ("role", "VARCHAR(32) NOT NULL DEFAULT 'candidate'"),
        ("is_active", "BOOLEAN NOT NULL DEFAULT 1" if dialect == "sqlite" else "BOOLEAN NOT NULL DEFAULT TRUE"),
        ("is_verified", "BOOLEAN NOT NULL DEFAULT 0" if dialect == "sqlite" else "BOOLEAN NOT NULL DEFAULT FALSE"),
        ("email_verified_at", "DATETIME" if dialect == "sqlite" else "TIMESTAMPTZ"),
        ("failed_login_attempts", "INTEGER NOT NULL DEFAULT 0"),
        ("locked_until", "DATETIME" if dialect == "sqlite" else "TIMESTAMPTZ"),
        ("password_changed_at", "DATETIME" if dialect == "sqlite" else "TIMESTAMPTZ"),
    ]

    if dialect == "sqlite":
        res = await conn.execute(text("PRAGMA table_info(users)"))
        existing_cols = {row[1] for row in res.fetchall()}
    else:
        res = await conn.execute(
            text(
                "SELECT column_name FROM information_schema.columns "
                "WHERE table_name = 'users'"
            )
        )
        existing_cols = {row[0] for row in res.fetchall()}

    if not existing_cols:
        return

    added_any = False
    for col_name, col_def in columns_to_add:
        if col_name not in existing_cols:
            await conn.execute(text(f"ALTER TABLE users ADD COLUMN {col_name} {col_def}"))
            added_any = True

    # Quarantine any legacy accounts created without a password hash
    if added_any or "password_hash" in existing_cols:
        await conn.execute(
            text(
                "UPDATE users SET is_active = 0 WHERE password_hash IS NULL"
                if dialect == "sqlite"
                else "UPDATE users SET is_active = FALSE WHERE password_hash IS NULL"
            )
        )


async def init_db() -> None:
    """
    Initialize database schema tables and safely migrate existing auth columns.
    Never seeds demo users or passwords into application databases.
    """
    import models  # noqa: F401
    from models import Base

    try:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
            await _ensure_auth_columns(conn)
        logger.info("Database schema verified (auth tables and columns ready).")
    except Exception as exc:
        logger.warning(f"Database schema auto-init skipped or failed: {exc}")


async def get_db_session() -> AsyncGenerator[AsyncSession, None]:
    """
    FastAPI dependency that yields an active transactional async database session.
    """
    async with AsyncSessionFactory() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


# Alias for dependency consistency across endpoints
get_db = get_db_session


async def check_database_health() -> Dict[str, Any]:
    """
    Execute a lightweight ping to verify database connectivity and measure latency.
    """
    start_time = time.perf_counter()
    try:
        async with AsyncSessionFactory() as session:
            await session.execute(text("SELECT 1"))
        latency_ms = round((time.perf_counter() - start_time) * 1000, 2)
        return {
            "connected": True,
            "latency_ms": latency_ms,
            "status": "healthy",
        }
    except Exception as exc:
        latency_ms = round((time.perf_counter() - start_time) * 1000, 2)
        logger.warning(f"Database health check failed: {exc}")
        return {
            "connected": False,
            "latency_ms": latency_ms,
            "status": "unhealthy",
            "error": str(exc),
        }
