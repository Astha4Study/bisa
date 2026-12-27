-- +goose Up
ALTER TABLE auth_sessions
    ADD COLUMN IF NOT EXISTS device_name VARCHAR(120),
    ADD COLUMN IF NOT EXISTS device_type VARCHAR(20) NOT NULL DEFAULT 'web',
    ADD COLUMN IF NOT EXISTS last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_auth_sessions_user_devices
    ON auth_sessions(user_id, last_seen_at DESC)
    WHERE revoked_at IS NULL;

-- +goose Down
DROP INDEX IF EXISTS idx_auth_sessions_user_devices;
ALTER TABLE auth_sessions
    DROP COLUMN IF EXISTS last_seen_at,
    DROP COLUMN IF EXISTS device_type,
    DROP COLUMN IF EXISTS device_name;
