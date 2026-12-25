-- +goose Up
CREATE TABLE transactions (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id   UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    external_id VARCHAR(255),                    -- ID dari sistem kasir/ERP
    amount      DECIMAL(15,2) NOT NULL,
    currency    VARCHAR(10) DEFAULT 'IDR',
    status      VARCHAR(50) NOT NULL DEFAULT 'pending', -- pending | completed | flagged | blocked
    customer_name  VARCHAR(255),
    customer_phone VARCHAR(50),
    occurred_at TIMESTAMPTZ NOT NULL,
    metadata    JSONB DEFAULT '{}',
    created_at  TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_transactions_tenant_occurred ON transactions(tenant_id, occurred_at DESC);

-- +goose Down
DROP TABLE transactions;
