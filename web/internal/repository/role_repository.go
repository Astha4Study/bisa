package repository

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"sort"
	"sync"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgconn"

	"bisa/internal/model"
)

var (
	ErrRoleNotFound    = errors.New("role not found")
	ErrDuplicateRole   = errors.New("role already exists for store")
	ErrUnknownPerm     = errors.New("unknown permission key")
	ErrAssignmentNotIn = errors.New("role does not belong to store")
)

// RoleRepository defines store-scoped RBAC operations matching the
// permissions / store_roles / store_role_permissions / store_user_roles
// tables.
type RoleRepository interface {
	List(ctx context.Context, storeID string) ([]model.Role, error)
	FindByID(ctx context.Context, storeID, id string) (model.Role, bool, error)
	FindByName(ctx context.Context, storeID, name string) (model.Role, bool, error)
	Create(ctx context.Context, storeID string, role model.Role) (model.Role, error)
	ReplacePermissions(ctx context.Context, storeID, roleID string, keys []string) (model.Role, bool, error)
	FindUserRole(ctx context.Context, storeID, userID string) (model.Role, bool, error)
	Assign(ctx context.Context, storeID, userID, roleID, assignedBy string) error
	EnsureSystemRoles(ctx context.Context, storeID string) error
}

// InMemoryRoleRepository is an in-memory RoleRepository used by tests.
type InMemoryRoleRepository struct {
	mu          sync.RWMutex
	roles       map[string]model.Role
	assignments map[string]string // storeID + "|" + userID -> roleID
}

func NewInMemoryRoleRepository() *InMemoryRoleRepository {
	return &InMemoryRoleRepository{
		roles:       make(map[string]model.Role),
		assignments: make(map[string]string),
	}
}

func assignmentKey(storeID, userID string) string {
	return storeID + "|" + userID
}

func (r *InMemoryRoleRepository) List(_ context.Context, storeID string) ([]model.Role, error) {
	if storeID == "" {
		return nil, ErrStoreIDRequired
	}

	r.mu.RLock()
	defer r.mu.RUnlock()

	roles := make([]model.Role, 0)
	for _, role := range r.roles {
		if role.StoreID == storeID {
			roles = append(roles, role)
		}
	}
	sort.Slice(roles, func(i, j int) bool { return roles[i].Name < roles[j].Name })
	return roles, nil
}

func (r *InMemoryRoleRepository) FindByID(_ context.Context, storeID, id string) (model.Role, bool, error) {
	if storeID == "" {
		return model.Role{}, false, ErrStoreIDRequired
	}

	r.mu.RLock()
	defer r.mu.RUnlock()

	role, ok := r.roles[id]
	if !ok || role.StoreID != storeID {
		return model.Role{}, false, nil
	}
	return role, true, nil
}

func (r *InMemoryRoleRepository) FindByName(_ context.Context, storeID, name string) (model.Role, bool, error) {
	if storeID == "" {
		return model.Role{}, false, ErrStoreIDRequired
	}

	r.mu.RLock()
	defer r.mu.RUnlock()

	for _, role := range r.roles {
		if role.StoreID == storeID && role.Name == name {
			return role, true, nil
		}
	}
	return model.Role{}, false, nil
}

func (r *InMemoryRoleRepository) Create(_ context.Context, storeID string, role model.Role) (model.Role, error) {
	if storeID == "" {
		return model.Role{}, ErrStoreIDRequired
	}
	for _, key := range role.Permissions {
		if !model.IsKnownPermission(key) {
			return model.Role{}, ErrUnknownPerm
		}
	}

	r.mu.Lock()
	defer r.mu.Unlock()

	for _, existing := range r.roles {
		if existing.StoreID == storeID && existing.Name == role.Name {
			return model.Role{}, ErrDuplicateRole
		}
	}
	if role.ID == "" {
		role.ID = uuid.NewString()
	}
	role.StoreID = storeID
	if role.Permissions == nil {
		role.Permissions = []string{}
	}
	r.roles[role.ID] = role
	return role, nil
}

func (r *InMemoryRoleRepository) ReplacePermissions(_ context.Context, storeID, roleID string, keys []string) (model.Role, bool, error) {
	if storeID == "" {
		return model.Role{}, false, ErrStoreIDRequired
	}
	for _, key := range keys {
		if !model.IsKnownPermission(key) {
			return model.Role{}, false, ErrUnknownPerm
		}
	}

	r.mu.Lock()
	defer r.mu.Unlock()

	role, ok := r.roles[roleID]
	if !ok || role.StoreID != storeID {
		return model.Role{}, false, nil
	}
	role.Permissions = append([]string{}, keys...)
	r.roles[roleID] = role
	return role, true, nil
}

func (r *InMemoryRoleRepository) FindUserRole(_ context.Context, storeID, userID string) (model.Role, bool, error) {
	if storeID == "" {
		return model.Role{}, false, ErrStoreIDRequired
	}

	r.mu.RLock()
	defer r.mu.RUnlock()

	roleID, ok := r.assignments[assignmentKey(storeID, userID)]
	if !ok {
		return model.Role{}, false, nil
	}
	role, ok := r.roles[roleID]
	if !ok || role.StoreID != storeID {
		return model.Role{}, false, nil
	}
	return role, true, nil
}

func (r *InMemoryRoleRepository) Assign(_ context.Context, storeID, userID, roleID, _ string) error {
	if storeID == "" {
		return ErrStoreIDRequired
	}

	r.mu.Lock()
	defer r.mu.Unlock()

	role, ok := r.roles[roleID]
	if !ok || role.StoreID != storeID {
		return ErrAssignmentNotIn
	}
	r.assignments[assignmentKey(storeID, userID)] = roleID
	return nil
}

func (r *InMemoryRoleRepository) EnsureSystemRoles(_ context.Context, storeID string) error {
	_, err := r.ensureSystemRoles(storeID)
	return err
}

func (r *InMemoryRoleRepository) ensureSystemRoles(storeID string) (map[string]model.Role, error) {
	existing := make(map[string]model.Role)
	r.mu.Lock()
	for _, role := range r.roles {
		if role.StoreID == storeID {
			existing[role.Name] = role
		}
	}
	r.mu.Unlock()

	for _, definition := range model.SystemRoles {
		if _, ok := existing[definition.Name]; ok {
			continue
		}
		role, err := r.Create(context.Background(), storeID, model.Role{
			Name:        definition.Name,
			Description: definition.Description,
			IsSystem:    true,
			Permissions: definition.Permissions,
		})
		if err != nil && !errors.Is(err, ErrDuplicateRole) {
			return nil, err
		}
		existing[definition.Name] = role
	}
	return existing, nil
}

var _ RoleRepository = (*InMemoryRoleRepository)(nil)

// PostgresRoleRepository stores RBAC data in PostgreSQL.
type PostgresRoleRepository struct {
	db *sql.DB
}

func NewPostgresRoleRepository(db *sql.DB) *PostgresRoleRepository {
	return &PostgresRoleRepository{db: db}
}

var _ RoleRepository = (*PostgresRoleRepository)(nil)

func (r *PostgresRoleRepository) List(ctx context.Context, storeID string) ([]model.Role, error) {
	if storeID == "" {
		return nil, ErrStoreIDRequired
	}

	rows, err := r.db.QueryContext(ctx, `
		SELECT id::text, name, COALESCE(description, ''), is_system
		FROM store_roles
		WHERE store_id = $1
		ORDER BY name`, storeID)
	if err != nil {
		return nil, fmt.Errorf("list roles: %w", err)
	}
	defer rows.Close()

	roles := make([]model.Role, 0)
	for rows.Next() {
		var role model.Role
		if err := rows.Scan(&role.ID, &role.Name, &role.Description, &role.IsSystem); err != nil {
			return nil, fmt.Errorf("scan role: %w", err)
		}
		role.StoreID = storeID
		roles = append(roles, role)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate roles: %w", err)
	}
	for i := range roles {
		permissions, err := r.permissions(ctx, storeID, roles[i].ID)
		if err != nil {
			return nil, err
		}
		roles[i].Permissions = permissions
	}
	return roles, nil
}

func (r *PostgresRoleRepository) permissions(ctx context.Context, storeID, roleID string) ([]string, error) {
	rows, err := r.db.QueryContext(ctx, `
		SELECT permission_key
		FROM store_role_permissions
		WHERE store_id = $1 AND role_id = $2
		ORDER BY permission_key`, storeID, roleID)
	if err != nil {
		return nil, fmt.Errorf("list role permissions: %w", err)
	}
	defer rows.Close()

	keys := make([]string, 0)
	for rows.Next() {
		var key string
		if err := rows.Scan(&key); err != nil {
			return nil, fmt.Errorf("scan role permission: %w", err)
		}
		keys = append(keys, key)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate role permissions: %w", err)
	}
	return keys, nil
}

const roleColumns = `id::text, name, COALESCE(description, ''), is_system`

func (r *PostgresRoleRepository) findOne(ctx context.Context, query string, args ...any) (model.Role, bool, error) {
	var role model.Role
	err := r.db.QueryRowContext(ctx, query, args...).Scan(&role.ID, &role.Name, &role.Description, &role.IsSystem)
	if errors.Is(err, sql.ErrNoRows) {
		return model.Role{}, false, nil
	}
	if err != nil {
		return model.Role{}, false, err
	}
	return role, true, nil
}

func (r *PostgresRoleRepository) FindByID(ctx context.Context, storeID, id string) (model.Role, bool, error) {
	if storeID == "" {
		return model.Role{}, false, ErrStoreIDRequired
	}
	role, ok, err := r.findOne(ctx, `
		SELECT `+roleColumns+`
		FROM store_roles
		WHERE store_id = $1 AND id = $2`, storeID, id)
	if err != nil || !ok {
		return model.Role{}, ok, err
	}
	role.StoreID = storeID
	permissions, err := r.permissions(ctx, storeID, role.ID)
	if err != nil {
		return model.Role{}, false, err
	}
	role.Permissions = permissions
	return role, true, nil
}

func (r *PostgresRoleRepository) FindByName(ctx context.Context, storeID, name string) (model.Role, bool, error) {
	if storeID == "" {
		return model.Role{}, false, ErrStoreIDRequired
	}
	role, ok, err := r.findOne(ctx, `
		SELECT `+roleColumns+`
		FROM store_roles
		WHERE store_id = $1 AND name = $2`, storeID, name)
	if err != nil || !ok {
		return model.Role{}, ok, err
	}
	role.StoreID = storeID
	permissions, err := r.permissions(ctx, storeID, role.ID)
	if err != nil {
		return model.Role{}, false, err
	}
	role.Permissions = permissions
	return role, true, nil
}

func (r *PostgresRoleRepository) Create(ctx context.Context, storeID string, role model.Role) (model.Role, error) {
	if storeID == "" {
		return model.Role{}, ErrStoreIDRequired
	}
	for _, key := range role.Permissions {
		if !model.IsKnownPermission(key) {
			return model.Role{}, ErrUnknownPerm
		}
	}

	var created model.Role
	err := r.db.QueryRowContext(ctx, `
		INSERT INTO store_roles (store_id, name, description, is_system)
		VALUES ($1, $2, NULLIF($3, ''), $4)
		RETURNING `+roleColumns,
		storeID, role.Name, role.Description, role.IsSystem,
	).Scan(&created.ID, &created.Name, &created.Description, &created.IsSystem)
	if err != nil {
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == "23505" {
			return model.Role{}, ErrDuplicateRole
		}
		return model.Role{}, fmt.Errorf("create role: %w", err)
	}
	created.StoreID = storeID

	if len(role.Permissions) > 0 {
		if _, _, err := r.ReplacePermissions(ctx, storeID, created.ID, role.Permissions); err != nil {
			return model.Role{}, err
		}
	}
	created.Permissions = append([]string{}, role.Permissions...)
	return created, nil
}

func (r *PostgresRoleRepository) ReplacePermissions(ctx context.Context, storeID, roleID string, keys []string) (model.Role, bool, error) {
	if storeID == "" {
		return model.Role{}, false, ErrStoreIDRequired
	}
	for _, key := range keys {
		if !model.IsKnownPermission(key) {
			return model.Role{}, false, ErrUnknownPerm
		}
	}

	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return model.Role{}, false, fmt.Errorf("begin role permissions tx: %w", err)
	}
	defer tx.Rollback()

	var role model.Role
	err = tx.QueryRowContext(ctx, `
		SELECT `+roleColumns+`
		FROM store_roles
		WHERE store_id = $1 AND id = $2`, storeID, roleID,
	).Scan(&role.ID, &role.Name, &role.Description, &role.IsSystem)
	if errors.Is(err, sql.ErrNoRows) {
		return model.Role{}, false, nil
	}
	if err != nil {
		return model.Role{}, false, fmt.Errorf("find role: %w", err)
	}

	if _, err := tx.ExecContext(ctx, `
		DELETE FROM store_role_permissions
		WHERE store_id = $1 AND role_id = $2`, storeID, roleID); err != nil {
		return model.Role{}, false, fmt.Errorf("clear role permissions: %w", err)
	}
	for _, key := range keys {
		if _, err := tx.ExecContext(ctx, `
			INSERT INTO store_role_permissions (store_id, role_id, permission_key)
			VALUES ($1, $2, $3)`, storeID, roleID, key); err != nil {
			return model.Role{}, false, fmt.Errorf("insert role permission: %w", err)
		}
	}
	if err := tx.Commit(); err != nil {
		return model.Role{}, false, fmt.Errorf("commit role permissions: %w", err)
	}

	role.StoreID = storeID
	role.Permissions = append([]string{}, keys...)
	return role, true, nil
}

func (r *PostgresRoleRepository) FindUserRole(ctx context.Context, storeID, userID string) (model.Role, bool, error) {
	if storeID == "" {
		return model.Role{}, false, ErrStoreIDRequired
	}

	var role model.Role
	err := r.db.QueryRowContext(ctx, `
		SELECT r.id::text, r.name, COALESCE(r.description, ''), r.is_system
		FROM store_user_roles tur
		JOIN store_roles r
		  ON r.store_id = tur.store_id AND r.id = tur.role_id
		WHERE tur.store_id = $1 AND tur.user_id = $2`, storeID, userID,
	).Scan(&role.ID, &role.Name, &role.Description, &role.IsSystem)
	if errors.Is(err, sql.ErrNoRows) {
		return model.Role{}, false, nil
	}
	if err != nil {
		return model.Role{}, false, fmt.Errorf("find user role: %w", err)
	}
	role.StoreID = storeID
	permissions, err := r.permissions(ctx, storeID, role.ID)
	if err != nil {
		return model.Role{}, false, err
	}
	role.Permissions = permissions
	return role, true, nil
}

func (r *PostgresRoleRepository) Assign(ctx context.Context, storeID, userID, roleID, assignedBy string) error {
	if storeID == "" {
		return ErrStoreIDRequired
	}

	var assignedByArg any
	if assignedBy != "" {
		assignedByArg = assignedBy
	}

	_, err := r.db.ExecContext(ctx, `
		INSERT INTO store_user_roles (store_id, user_id, role_id, assigned_by)
		VALUES ($1, $2, $3, $4)
		ON CONFLICT (store_id, user_id) DO UPDATE
		SET role_id = EXCLUDED.role_id,
		    assigned_by = EXCLUDED.assigned_by,
		    assigned_at = now()`,
		storeID, userID, roleID, assignedByArg)
	if err != nil {
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == "23503" {
			return ErrAssignmentNotIn
		}
		return fmt.Errorf("assign role: %w", err)
	}
	return nil
}

func (r *PostgresRoleRepository) EnsureSystemRoles(ctx context.Context, storeID string) error {
	if storeID == "" {
		return ErrStoreIDRequired
	}

	for _, definition := range model.SystemRoles {
		for _, key := range definition.Permissions {
			if _, err := r.db.ExecContext(ctx, `
				INSERT INTO permissions (key, description)
				VALUES ($1, $2)
				ON CONFLICT (key) DO NOTHING`,
				key, permissionDescription(key)); err != nil {
				return fmt.Errorf("seed permission %s: %w", key, err)
			}
		}

		var roleID string
		err := r.db.QueryRowContext(ctx, `
			INSERT INTO store_roles (store_id, name, description, is_system)
			VALUES ($1, $2, $3, true)
			ON CONFLICT (store_id, name) DO UPDATE SET description = EXCLUDED.description
			RETURNING id::text`,
			storeID, definition.Name, definition.Description,
		).Scan(&roleID)
		if err != nil {
			return fmt.Errorf("seed role %s: %w", definition.Name, err)
		}

		for _, key := range definition.Permissions {
			if _, err := r.db.ExecContext(ctx, `
				INSERT INTO store_role_permissions (store_id, role_id, permission_key)
				VALUES ($1, $2, $3)
				ON CONFLICT DO NOTHING`, storeID, roleID, key); err != nil {
				return fmt.Errorf("seed role permission %s: %w", key, err)
			}
		}
	}
	return nil
}

func permissionDescription(key string) string {
	for _, permission := range model.PermissionCatalog {
		if permission.Key == key {
			return permission.Description
		}
	}
	return key
}
