-- Reversible Migration 001: Authentication, Sessions, Verification & Password Reset
-- Target: PostgreSQL 16+
-- Safe & non-destructive: preserves existing rows and leaves legacy users without
-- password_hash inactive/quarantined (unable to sign in until explicitly reset).

-- ==================== UP ====================
ALTER TABLE users
    ADD COLUMN IF NOT EXISTS password_hash VARCHAR(512),
    ADD COLUMN IF NOT EXISTS role VARCHAR(32) NOT NULL DEFAULT 'candidate',
    ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN IF NOT EXISTS is_verified BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS email_verified_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS failed_login_attempts INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS locked_until TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS password_changed_at TIMESTAMPTZ;

-- Quarantine legacy password-less accounts so they cannot be claimed by new users
UPDATE users SET is_active = FALSE WHERE password_hash IS NULL;

CREATE TABLE IF NOT EXISTS user_sessions (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
    refresh_token_hash VARCHAR(128) NOT NULL UNIQUE,
    token_family_id VARCHAR(64) NOT NULL,
    ip_address VARCHAR(45),
    user_agent VARCHAR(512),
    expires_at TIMESTAMPTZ NOT NULL,
    last_used_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id ON user_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_token_hash ON user_sessions(refresh_token_hash);
CREATE INDEX IF NOT EXISTS idx_user_sessions_family_id ON user_sessions(token_family_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_expires_at ON user_sessions(expires_at);

CREATE TABLE IF NOT EXISTS email_verification_tokens (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
    token_hash VARCHAR(128) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_email_verif_user_id ON email_verification_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_email_verif_token_hash ON email_verification_tokens(token_hash);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
    token_hash VARCHAR(128) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_pwd_reset_user_id ON password_reset_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_pwd_reset_token_hash ON password_reset_tokens(token_hash);

-- ==================== DOWN (Manual Rollback) ====================
-- DROP TABLE IF EXISTS password_reset_tokens;
-- DROP TABLE IF EXISTS email_verification_tokens;
-- DROP TABLE IF EXISTS user_sessions;
-- ALTER TABLE users
--     DROP COLUMN IF EXISTS password_changed_at,
--     DROP COLUMN IF EXISTS locked_until,
--     DROP COLUMN IF EXISTS failed_login_attempts,
--     DROP COLUMN IF EXISTS email_verified_at,
--     DROP COLUMN IF EXISTS is_verified,
--     DROP COLUMN IF EXISTS is_active,
--     DROP COLUMN IF EXISTS role,
--     DROP COLUMN IF EXISTS password_hash;
