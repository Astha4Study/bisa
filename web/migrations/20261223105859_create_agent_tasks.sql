-- +goose Up
CREATE TABLE agent_tasks (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id   UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id     UUID NOT NULL REFERENCES users(id),
    goal        TEXT NOT NULL,                   -- "Cek transaksi mencurigakan minggu ini..."
    status      VARCHAR(50) NOT NULL DEFAULT 'pending', -- pending | planning | running | waiting_approval | done | failed
    plan        JSONB,                           -- hasil Orchestrator: daftar subtask
    result      JSONB,                           -- hasil akhir
    created_at  TIMESTAMPTZ DEFAULT now(),
    updated_at  TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_agent_tasks_tenant_status ON agent_tasks(tenant_id, status);

-- +goose Down
DROP TABLE agent_tasks;
