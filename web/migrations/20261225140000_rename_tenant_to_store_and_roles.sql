-- +goose Up
-- Rename the workspace table and its columns from "tenant" to "store".
ALTER TABLE tenants RENAME TO stores;

ALTER TABLE tenant_roles RENAME TO store_roles;
ALTER TABLE tenant_role_permissions RENAME TO store_role_permissions;
ALTER TABLE tenant_user_roles RENAME TO store_user_roles;
ALTER TABLE tenant_invites RENAME TO store_invites;

ALTER TABLE users RENAME COLUMN tenant_id TO store_id;
ALTER TABLE transactions RENAME COLUMN tenant_id TO store_id;
ALTER TABLE agent_tasks RENAME COLUMN tenant_id TO store_id;
ALTER TABLE approvals RENAME COLUMN tenant_id TO store_id;
ALTER TABLE audit_logs RENAME COLUMN tenant_id TO store_id;
ALTER TABLE store_roles RENAME COLUMN tenant_id TO store_id;
ALTER TABLE store_role_permissions RENAME COLUMN tenant_id TO store_id;
ALTER TABLE store_user_roles RENAME COLUMN tenant_id TO store_id;
ALTER TABLE store_invites RENAME COLUMN tenant_id TO store_id;
ALTER TABLE auth_sessions RENAME COLUMN tenant_id TO store_id;

-- Consolidate roles: only "owner" and "staff" remain. Move every admin user
-- and role assignment to the store's owner role before removing admin.
INSERT INTO store_roles (store_id, name, description, is_system)
SELECT stores.id, 'owner', 'Pemilik usaha dengan tim', true
FROM stores
ON CONFLICT (store_id, name) DO NOTHING;

INSERT INTO store_role_permissions (store_id, role_id, permission_key)
SELECT owner.store_id, owner.id, permissions.key
FROM store_roles owner
JOIN permissions ON true
WHERE owner.name = 'owner'
ON CONFLICT DO NOTHING;

UPDATE users SET role = 'owner' WHERE role = 'admin';

UPDATE store_user_roles assignment
SET role_id = owner.id
FROM store_roles admin
JOIN store_roles owner
  ON owner.store_id = admin.store_id
 AND owner.name = 'owner'
WHERE assignment.role_id = admin.id
  AND admin.name = 'admin';

DELETE FROM store_roles WHERE name = 'admin';

ALTER TABLE users ALTER COLUMN role SET DEFAULT 'owner';

-- +goose Down
ALTER TABLE users ALTER COLUMN role SET DEFAULT 'operator';

INSERT INTO store_roles (store_id, name, description, is_system)
SELECT stores.id, 'admin', 'Pengelola usaha mandiri', true
FROM stores
ON CONFLICT (store_id, name) DO NOTHING;

ALTER TABLE auth_sessions RENAME COLUMN store_id TO tenant_id;
ALTER TABLE store_invites RENAME COLUMN store_id TO tenant_id;
ALTER TABLE store_user_roles RENAME COLUMN store_id TO tenant_id;
ALTER TABLE store_role_permissions RENAME COLUMN store_id TO tenant_id;
ALTER TABLE store_roles RENAME COLUMN store_id TO tenant_id;
ALTER TABLE audit_logs RENAME COLUMN store_id TO tenant_id;
ALTER TABLE approvals RENAME COLUMN store_id TO tenant_id;
ALTER TABLE agent_tasks RENAME COLUMN store_id TO tenant_id;
ALTER TABLE transactions RENAME COLUMN store_id TO tenant_id;
ALTER TABLE users RENAME COLUMN store_id TO tenant_id;

ALTER TABLE store_invites RENAME TO tenant_invites;
ALTER TABLE store_user_roles RENAME TO tenant_user_roles;
ALTER TABLE store_role_permissions RENAME TO tenant_role_permissions;
ALTER TABLE store_roles RENAME TO tenant_roles;
ALTER TABLE stores RENAME TO tenants;
