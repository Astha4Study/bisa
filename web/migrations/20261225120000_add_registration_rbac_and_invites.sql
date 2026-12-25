-- +goose Up
-- Keep users.tenant_id as the workspace membership boundary for the current
-- application. The role column remains for compatibility while authorization
-- migrates to tenant_user_roles.
ALTER TABLE users
    ADD CONSTRAINT users_tenant_id_id_key UNIQUE (tenant_id, id),
    ADD COLUMN approval_pin_hash TEXT;

CREATE TABLE permissions (
    key         VARCHAR(100) PRIMARY KEY,
    description TEXT NOT NULL
);

CREATE TABLE tenant_roles (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id   UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    name        VARCHAR(100) NOT NULL,
    description TEXT,
    is_system   BOOLEAN NOT NULL DEFAULT false,
    created_by  UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (tenant_id, name),
    UNIQUE (tenant_id, id)
);

CREATE TABLE tenant_role_permissions (
    tenant_id     UUID NOT NULL,
    role_id       UUID NOT NULL,
    permission_key VARCHAR(100) NOT NULL REFERENCES permissions(key) ON DELETE CASCADE,
    PRIMARY KEY (tenant_id, role_id, permission_key),
    FOREIGN KEY (tenant_id, role_id)
        REFERENCES tenant_roles(tenant_id, id) ON DELETE CASCADE
);

-- One assigned RBAC role per user per tenant. Roles and users must belong to
-- the same tenant; this is enforced by the composite foreign keys.
CREATE TABLE tenant_user_roles (
    tenant_id   UUID NOT NULL,
    user_id     UUID NOT NULL,
    role_id     UUID NOT NULL,
    assigned_by UUID REFERENCES users(id) ON DELETE SET NULL,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (tenant_id, user_id),
    FOREIGN KEY (tenant_id, user_id)
        REFERENCES users(tenant_id, id) ON DELETE CASCADE,
    FOREIGN KEY (tenant_id, role_id)
        REFERENCES tenant_roles(tenant_id, id) ON DELETE CASCADE
);

CREATE TABLE tenant_invites (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id   UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    code_hash   BYTEA NOT NULL UNIQUE,
    created_by  UUID NOT NULL,
    expires_at  TIMESTAMPTZ NOT NULL,
    max_uses    INTEGER NOT NULL DEFAULT 1 CHECK (max_uses > 0),
    uses_count  INTEGER NOT NULL DEFAULT 0 CHECK (uses_count >= 0 AND uses_count <= max_uses),
    revoked_at  TIMESTAMPTZ,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    FOREIGN KEY (tenant_id, created_by)
        REFERENCES users(tenant_id, id) ON DELETE CASCADE
);

CREATE INDEX idx_tenant_invites_active
    ON tenant_invites(tenant_id, expires_at)
    WHERE revoked_at IS NULL;

-- Create the built-in roles for every current tenant. Preserve any legacy role
-- names as tenant roles so existing users are not silently promoted or demoted.
INSERT INTO tenant_roles (tenant_id, name, description, is_system)
SELECT tenants.id, built_in.name, built_in.description, true
FROM tenants
CROSS JOIN (VALUES
    ('admin', 'Pengelola usaha mandiri'),
    ('owner', 'Pemilik usaha dengan tim'),
    ('staff', 'Anggota workspace Owner')
) AS built_in(name, description)
ON CONFLICT (tenant_id, name) DO NOTHING;

INSERT INTO tenant_roles (tenant_id, name, description, is_system)
SELECT DISTINCT users.tenant_id, users.role, 'Role lama; tinjau sebelum dihapus.', false
FROM users
WHERE users.role NOT IN ('admin', 'owner', 'staff')
ON CONFLICT (tenant_id, name) DO NOTHING;

-- Backfill a role assignment for existing users without changing their current
-- users.role values. New registration and role changes must write both during
-- the transition; tenant_user_roles is the RBAC source of truth going forward.
INSERT INTO tenant_user_roles (tenant_id, user_id, role_id)
SELECT users.tenant_id, users.id, tenant_roles.id
FROM users
JOIN tenant_roles
  ON tenant_roles.tenant_id = users.tenant_id
 AND tenant_roles.name = users.role
ON CONFLICT (tenant_id, user_id) DO NOTHING;

-- +goose Down
DROP TABLE tenant_invites;
DROP TABLE tenant_user_roles;
DROP TABLE tenant_role_permissions;
DROP TABLE tenant_roles;
DROP TABLE permissions;
ALTER TABLE users DROP COLUMN approval_pin_hash;
ALTER TABLE users DROP CONSTRAINT users_tenant_id_id_key;
