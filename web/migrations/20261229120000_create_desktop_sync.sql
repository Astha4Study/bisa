-- +goose Up
CREATE TABLE IF NOT EXISTS desktop_sources (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id    UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
    folder      TEXT NOT NULL,
    file_name   VARCHAR(255) NOT NULL,
    file_path   TEXT NOT NULL,
    kind        VARCHAR(120) NOT NULL DEFAULT '',
    schema_name VARCHAR(500) NOT NULL DEFAULT '',
    row_count   BIGINT NOT NULL DEFAULT 0,
    enabled     BOOLEAN NOT NULL DEFAULT true,
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (store_id, file_path)
);

CREATE INDEX IF NOT EXISTS idx_desktop_sources_store
    ON desktop_sources(store_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS desktop_sync_logs (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id    UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
    source      VARCHAR(255) NOT NULL,
    folder      TEXT NOT NULL DEFAULT '',
    change_text VARCHAR(255) NOT NULL,
    detail      TEXT NOT NULL DEFAULT '',
    status      VARCHAR(30) NOT NULL DEFAULT 'Berhasil',
    duration_ms BIGINT NOT NULL DEFAULT 0,
    size_bytes  BIGINT NOT NULL DEFAULT 0,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_desktop_sync_logs_store
    ON desktop_sync_logs(store_id, created_at DESC);

INSERT INTO permissions (key, description)
VALUES ('desktop.sync', 'Sinkronkan sumber lokal desktop dengan workspace')
ON CONFLICT (key) DO NOTHING;

INSERT INTO store_role_permissions (store_id, role_id, permission_key)
SELECT role.store_id, role.id, 'desktop.sync'
FROM store_roles role
WHERE role.name = 'owner'
ON CONFLICT DO NOTHING;

-- +goose Down
DROP TABLE IF EXISTS desktop_sync_logs;
DROP TABLE IF EXISTS desktop_sources;
DELETE FROM store_role_permissions WHERE permission_key = 'desktop.sync';
DELETE FROM permissions WHERE key = 'desktop.sync';
