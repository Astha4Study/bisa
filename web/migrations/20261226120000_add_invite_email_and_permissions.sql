-- +goose Up
ALTER TABLE store_invites ADD COLUMN IF NOT EXISTS email VARCHAR(255);
ALTER TABLE store_invites ADD COLUMN IF NOT EXISTS permissions JSONB NOT NULL DEFAULT '[]'::jsonb;

-- +goose Down
ALTER TABLE store_invites DROP COLUMN IF EXISTS permissions;
ALTER TABLE store_invites DROP COLUMN IF EXISTS email;
