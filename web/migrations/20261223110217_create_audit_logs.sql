-- +goose Up
CREATE TABLE audit_logs (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id   UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id     UUID REFERENCES users(id),
    action      VARCHAR(100) NOT NULL,           -- task.created | approval.approved | transaction.flagged
    entity_type VARCHAR(50),                     -- task | approval | transaction | user
    entity_id   UUID,
    detail      JSONB DEFAULT '{}',
    request_id  VARCHAR(100),                    -- dari middleware requestid
    created_at  TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_audit_logs_tenant_created ON audit_logs(tenant_id, created_at DESC);

-- +goose Down
DROP TABLE audit_logs;
