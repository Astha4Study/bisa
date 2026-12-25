-- +goose Up
CREATE TABLE approvals (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id   UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    task_id     UUID NOT NULL REFERENCES agent_tasks(id) ON DELETE CASCADE,
    action      TEXT NOT NULL,                   -- "Kirim notif ke 3 pelanggan"
    reasoning   TEXT NOT NULL,                   -- reasoning trace untuk ditampilkan ke user
    payload     JSONB NOT NULL,                  -- data yang akan dieksekusi (draft action)
    status      VARCHAR(50) NOT NULL DEFAULT 'pending', -- pending | approved | rejected | revised
    decided_by  UUID REFERENCES users(id),
    decided_at  TIMESTAMPTZ,
    decision_note TEXT,                          -- alasan user (opsional)
    created_at  TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_approvals_tenant_status ON approvals(tenant_id, status);

-- +goose Down
DROP TABLE approvals;
