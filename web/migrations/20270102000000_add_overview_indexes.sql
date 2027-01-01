-- +goose Up
CREATE INDEX IF NOT EXISTS idx_ai_gateway_logs_store_created
    ON ai_gateway_logs (store_id, created_at DESC);

-- +goose Down
DROP INDEX IF EXISTS idx_ai_gateway_logs_store_created;
