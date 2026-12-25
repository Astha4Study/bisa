-- +goose Up
CREATE TABLE tenants (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name        VARCHAR(255) NOT NULL,
    slug        VARCHAR(100) UNIQUE NOT NULL,   -- misal "warung-kopi-budi"
    plan        VARCHAR(50) DEFAULT 'free',     -- free | pro | enterprise
    created_at  TIMESTAMPTZ DEFAULT now(),
    updated_at  TIMESTAMPTZ DEFAULT now()
);

-- +goose Down
DROP TABLE tenants;