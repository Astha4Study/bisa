-- +goose Up
CREATE TABLE store_join_requests (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id      UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
    user_id       UUID NOT NULL,
    invite_id     UUID NOT NULL REFERENCES store_invites(id) ON DELETE CASCADE,
    status        VARCHAR(20) NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending', 'approved', 'rejected')),
    requested_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    reviewed_by   UUID REFERENCES users(id) ON DELETE SET NULL,
    reviewed_at   TIMESTAMPTZ,
    decision_note TEXT,
    UNIQUE (store_id, user_id),
    FOREIGN KEY (store_id, user_id)
        REFERENCES users(store_id, id) ON DELETE CASCADE
);

CREATE INDEX idx_store_join_requests_pending
    ON store_join_requests(store_id, requested_at DESC)
    WHERE status = 'pending';

-- +goose Down
DROP TABLE store_join_requests;
