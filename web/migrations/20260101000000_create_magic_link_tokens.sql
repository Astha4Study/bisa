-- +goose Up
-- Magic link login: opaque single-use tokens, only the SHA-256 hash is stored.
CREATE TABLE IF NOT EXISTS magic_link_tokens (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email       VARCHAR(254) NOT NULL,
    token_hash  BYTEA NOT NULL UNIQUE,
    expires_at  TIMESTAMPTZ NOT NULL,
    used_at     TIMESTAMPTZ,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_magic_link_tokens_email
    ON magic_link_tokens(email, created_at DESC);

-- +goose Down
DROP TABLE IF EXISTS magic_link_tokens;
