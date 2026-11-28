ALTER TABLE users
    ADD COLUMN IF NOT EXISTS password_reset_hash BYTEA,
    ADD COLUMN IF NOT EXISTS password_reset_expires_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS password_reset_requested_at TIMESTAMPTZ;

CREATE UNIQUE INDEX IF NOT EXISTS users_password_reset_hash_idx
    ON users (password_reset_hash) WHERE password_reset_hash IS NOT NULL;
