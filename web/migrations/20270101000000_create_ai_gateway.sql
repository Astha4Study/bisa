-- +goose Up
CREATE TABLE IF NOT EXISTS ai_providers (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name        VARCHAR(255) NOT NULL,
    base_url    VARCHAR(1000) NOT NULL,
    api_key     VARCHAR(1000) NOT NULL,
    models      JSONB NOT NULL DEFAULT '[]'::jsonb,
    status      VARCHAR(20) NOT NULL DEFAULT 'Aktif',
    ping_ms     BIGINT NOT NULL DEFAULT 0,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ai_providers_status_check CHECK (status IN ('Aktif', 'Fallback', 'Nonaktif'))
);

CREATE TABLE IF NOT EXISTS ai_pricing (
    model           VARCHAR(255) PRIMARY KEY,
    provider_label  VARCHAR(255) NOT NULL DEFAULT '',
    price_in        BIGINT NOT NULL DEFAULT 0,
    price_out       BIGINT NOT NULL DEFAULT 0,
    margin          BIGINT NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ai_gateway_logs (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id     UUID REFERENCES stores(id) ON DELETE SET NULL,
    store_name   VARCHAR(255) NOT NULL DEFAULT '',
    model        VARCHAR(255) NOT NULL,
    endpoint     VARCHAR(500) NOT NULL DEFAULT '',
    usage_in     BIGINT NOT NULL DEFAULT 0,
    usage_out    BIGINT NOT NULL DEFAULT 0,
    latency_ms   BIGINT NOT NULL DEFAULT 0,
    status_code  INTEGER NOT NULL DEFAULT 0,
    detail       TEXT NOT NULL DEFAULT '',
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_gateway_logs_created_at ON ai_gateway_logs (created_at DESC);

-- +goose Down
DROP TABLE IF EXISTS ai_gateway_logs;
DROP TABLE IF EXISTS ai_pricing;
DROP TABLE IF EXISTS ai_providers;
