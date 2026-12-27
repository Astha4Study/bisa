package repository

import (
	"context"
	"crypto/sha256"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"strings"
	"sync"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgconn"

	"bisa/internal/model"
)

var (
	ErrInviteNotFound      = errors.New("invite not found")
	ErrInviteInactive      = errors.New("invite is expired, revoked, or exhausted")
	ErrInviteExists        = errors.New("invite code already exists")
	ErrInviteEmailMismatch = errors.New("invite email does not match")
	ErrJoinRequestNotFound = errors.New("join request not found")
	ErrJoinRequestDecided  = errors.New("join request is no longer pending")
)

// InviteRepository defines store-scoped invite persistence. Codes are stored
// only as SHA-256 hashes, matching store_invites.code_hash.
type InviteRepository interface {
	Create(ctx context.Context, invite model.StoreInvite, code string) (model.StoreInvite, error)
	FindByCode(ctx context.Context, code string) (model.StoreInvite, bool, error)
	Consume(ctx context.Context, inviteID string) error
	// RequestStaffJoin consumes the invite and creates a staff account with a
	// pending request, without assigning workspace permissions.
	RequestStaffJoin(ctx context.Context, code, email string, user model.User) (model.User, model.StoreJoinRequest, error)
	FindJoinRequestByUser(ctx context.Context, storeID, userID string) (model.StoreJoinRequest, bool, error)
	ListPendingJoinRequests(ctx context.Context, storeID string) ([]model.StoreJoinRequest, error)
	ReviewJoinRequest(ctx context.Context, storeID, requestID, reviewerID, roleID string, approve bool, note string) (model.StoreJoinRequest, bool, error)
	List(ctx context.Context, storeID string) ([]model.StoreInvite, error)
	Revoke(ctx context.Context, storeID, inviteID string) (model.StoreInvite, bool, error)
}

// HashInviteCode returns the stored form of an invite code.
func HashInviteCode(code string) string {
	sum := sha256.Sum256([]byte(strings.TrimSpace(code)))
	return string(sum[:])
}

// InMemoryInviteRepository is an in-memory InviteRepository used by tests.
type InMemoryInviteRepository struct {
	mu           sync.RWMutex
	invites      map[string]model.StoreInvite
	hashes       map[string]string // code hash -> invite ID
	users        *InMemoryUserRepository
	roles        *InMemoryRoleRepository
	joinRequests map[string]model.StoreJoinRequest
}

func NewInMemoryInviteRepository() *InMemoryInviteRepository {
	return &InMemoryInviteRepository{
		invites:      make(map[string]model.StoreInvite),
		hashes:       make(map[string]string),
		joinRequests: make(map[string]model.StoreJoinRequest),
	}
}

// NewInMemoryInviteRepositoryWithUsers mirrors the Postgres redeem behavior by
// persisting the staff user and role assignment into the shared test repos.
func NewInMemoryInviteRepositoryWithUsers(users *InMemoryUserRepository, roles *InMemoryRoleRepository) *InMemoryInviteRepository {
	r := NewInMemoryInviteRepository()
	r.users = users
	r.roles = roles
	return r
}

func (r *InMemoryInviteRepository) Create(_ context.Context, invite model.StoreInvite, code string) (model.StoreInvite, error) {
	hash := HashInviteCode(code)

	r.mu.Lock()
	defer r.mu.Unlock()

	if _, exists := r.hashes[hash]; exists {
		return model.StoreInvite{}, ErrInviteExists
	}
	if invite.ID == "" {
		invite.ID = uuid.NewString()
	}
	if invite.MaxUses == 0 {
		invite.MaxUses = 1
	}
	if invite.CreatedAt.IsZero() {
		invite.CreatedAt = time.Now().UTC()
	}
	r.invites[invite.ID] = invite
	r.hashes[hash] = invite.ID
	return invite, nil
}

func (r *InMemoryInviteRepository) FindByCode(_ context.Context, code string) (model.StoreInvite, bool, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	id, ok := r.hashes[HashInviteCode(code)]
	if !ok {
		return model.StoreInvite{}, false, nil
	}
	invite, ok := r.invites[id]
	return invite, ok, nil
}

func (r *InMemoryInviteRepository) Consume(_ context.Context, inviteID string) error {
	r.mu.Lock()
	defer r.mu.Unlock()

	invite, ok := r.invites[inviteID]
	if !ok {
		return ErrInviteNotFound
	}
	if !invite.Active(time.Now().UTC()) {
		return ErrInviteInactive
	}
	invite.UsesCount++
	r.invites[inviteID] = invite
	return nil
}

func (r *InMemoryInviteRepository) RedeemStaff(ctx context.Context, code, email string, user model.User, roleID string) (model.User, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	id, ok := r.hashes[HashInviteCode(code)]
	if !ok {
		return model.User{}, ErrInviteNotFound
	}
	invite, ok := r.invites[id]
	if !ok {
		return model.User{}, ErrInviteNotFound
	}
	if !invite.Active(time.Now().UTC()) {
		return model.User{}, ErrInviteInactive
	}
	if invite.Email != "" && !strings.EqualFold(invite.Email, email) {
		return model.User{}, ErrInviteEmailMismatch
	}
	if user.ID == "" {
		user.ID = uuid.NewString()
	}
	user.StoreID = invite.StoreID
	if r.users != nil {
		created, err := r.users.Create(ctx, invite.StoreID, user)
		if err != nil {
			return model.User{}, err
		}
		user = created
		if r.roles != nil && roleID != "" {
			if err := r.roles.Assign(ctx, invite.StoreID, user.ID, roleID, invite.CreatedBy); err != nil {
				return model.User{}, err
			}
		}
	}
	invite.UsesCount++
	r.invites[invite.ID] = invite
	return user, nil
}

func (r *InMemoryInviteRepository) List(_ context.Context, storeID string) ([]model.StoreInvite, error) {
	if storeID == "" {
		return nil, ErrStoreIDRequired
	}

	r.mu.RLock()
	defer r.mu.RUnlock()

	invites := make([]model.StoreInvite, 0)
	for _, invite := range r.invites {
		if invite.StoreID == storeID {
			invites = append(invites, invite)
		}
	}
	return invites, nil
}

func (r *InMemoryInviteRepository) Revoke(_ context.Context, storeID, inviteID string) (model.StoreInvite, bool, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	invite, ok := r.invites[inviteID]
	if !ok || invite.StoreID != storeID {
		return model.StoreInvite{}, false, nil
	}
	now := time.Now().UTC()
	invite.RevokedAt = &now
	r.invites[inviteID] = invite
	return invite, true, nil
}

var _ InviteRepository = (*InMemoryInviteRepository)(nil)

// PostgresInviteRepository stores invites in PostgreSQL.
type PostgresInviteRepository struct {
	db *sql.DB
}

func NewPostgresInviteRepository(db *sql.DB) *PostgresInviteRepository {
	return &PostgresInviteRepository{db: db}
}

var _ InviteRepository = (*PostgresInviteRepository)(nil)

const inviteColumns = `
	id::text,
	store_id::text,
	created_by::text,
	COALESCE(email, ''),
	COALESCE(permissions, '[]'::jsonb),
	expires_at,
	max_uses,
	uses_count,
	revoked_at,
	created_at`

func scanInvite(row rowScanner) (model.StoreInvite, error) {
	var invite model.StoreInvite
	var permissionsRaw []byte
	err := row.Scan(
		&invite.ID,
		&invite.StoreID,
		&invite.CreatedBy,
		&invite.Email,
		&permissionsRaw,
		&invite.ExpiresAt,
		&invite.MaxUses,
		&invite.UsesCount,
		&invite.RevokedAt,
		&invite.CreatedAt,
	)
	if err == nil && len(permissionsRaw) > 0 {
		_ = json.Unmarshal(permissionsRaw, &invite.Permissions)
	}
	if invite.Permissions == nil {
		invite.Permissions = []string{}
	}
	return invite, err
}

func (r *PostgresInviteRepository) Create(ctx context.Context, invite model.StoreInvite, code string) (model.StoreInvite, error) {
	if invite.MaxUses <= 0 {
		invite.MaxUses = 1
	}

	permissions := invite.Permissions
	if permissions == nil {
		permissions = []string{}
	}
	permissionsJSON, err := json.Marshal(permissions)
	if err != nil {
		return model.StoreInvite{}, fmt.Errorf("marshal invite permissions: %w", err)
	}

	created, err := scanInvite(r.db.QueryRowContext(ctx, `
		INSERT INTO store_invites (store_id, code_hash, created_by, email, permissions, expires_at, max_uses)
		VALUES ($1, $2, $3, NULLIF($4, ''), $5, $6, $7)
		RETURNING `+inviteColumns,
		invite.StoreID,
		[]byte(HashInviteCode(code)),
		invite.CreatedBy,
		invite.Email,
		permissionsJSON,
		invite.ExpiresAt,
		invite.MaxUses,
	))
	if err != nil {
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == "23505" {
			return model.StoreInvite{}, ErrInviteExists
		}
		return model.StoreInvite{}, fmt.Errorf("create invite: %w", err)
	}
	return created, nil
}

func (r *PostgresInviteRepository) FindByCode(ctx context.Context, code string) (model.StoreInvite, bool, error) {
	invite, err := scanInvite(r.db.QueryRowContext(ctx, `
		SELECT `+inviteColumns+`
		FROM store_invites
		WHERE code_hash = $1`, []byte(HashInviteCode(code))))
	if errors.Is(err, sql.ErrNoRows) {
		return model.StoreInvite{}, false, nil
	}
	if err != nil {
		return model.StoreInvite{}, false, fmt.Errorf("find invite by code: %w", err)
	}
	return invite, true, nil
}

func (r *PostgresInviteRepository) Consume(ctx context.Context, inviteID string) error {
	tag, err := r.db.ExecContext(ctx, `
		UPDATE store_invites
		SET uses_count = uses_count + 1
		WHERE id = $1
		  AND revoked_at IS NULL
		  AND expires_at > now()
		  AND uses_count < max_uses`, inviteID)
	if err != nil {
		return fmt.Errorf("consume invite: %w", err)
	}
	if affected, err := tag.RowsAffected(); err == nil && affected == 0 {
		return ErrInviteInactive
	}
	return nil
}

func (r *PostgresInviteRepository) RedeemStaff(ctx context.Context, code, email string, user model.User, roleID string) (model.User, error) {
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return model.User{}, fmt.Errorf("begin redeem invite tx: %w", err)
	}
	defer tx.Rollback()

	var invite model.StoreInvite
	var permissionsRaw []byte
	err = tx.QueryRowContext(ctx, `
		SELECT `+inviteColumns+`
		FROM store_invites
		WHERE code_hash = $1
		FOR UPDATE`, []byte(HashInviteCode(code))).Scan(
		&invite.ID,
		&invite.StoreID,
		&invite.CreatedBy,
		&invite.Email,
		&permissionsRaw,
		&invite.ExpiresAt,
		&invite.MaxUses,
		&invite.UsesCount,
		&invite.RevokedAt,
		&invite.CreatedAt,
	)
	if errors.Is(err, sql.ErrNoRows) {
		return model.User{}, ErrInviteNotFound
	}
	if err != nil {
		return model.User{}, fmt.Errorf("find invite for redeem: %w", err)
	}
	if !invite.Active(time.Now().UTC()) {
		return model.User{}, ErrInviteInactive
	}
	if invite.Email != "" && !strings.EqualFold(invite.Email, email) {
		return model.User{}, ErrInviteEmailMismatch
	}

	user.StoreID = invite.StoreID
	if user.Role == "" {
		user.Role = "staff"
	}
	created, err := scanUser(tx.QueryRowContext(ctx, `
		INSERT INTO users (store_id, email, password_hash, name, role, approval_pin_hash, is_active)
		VALUES ($1, $2, $3, $4, $5, NULLIF($6, ''), $7)
		RETURNING `+userColumns,
		user.StoreID,
		user.Email,
		user.PasswordHash,
		user.Name,
		user.Role,
		user.ApprovalPinHash,
		user.IsActive,
	))
	if err != nil {
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == "23505" {
			return model.User{}, ErrDuplicateEmail
		}
		return model.User{}, fmt.Errorf("create staff user: %w", err)
	}

	if _, err := tx.ExecContext(ctx, `
		INSERT INTO store_user_roles (store_id, user_id, role_id, assigned_by)
		VALUES ($1, $2, $3, $4)
		ON CONFLICT (store_id, user_id) DO UPDATE
		SET role_id = EXCLUDED.role_id, assigned_by = EXCLUDED.assigned_by, assigned_at = now()`,
		invite.StoreID, created.ID, roleID, invite.CreatedBy); err != nil {
		return model.User{}, fmt.Errorf("assign staff role: %w", err)
	}

	tag, err := tx.ExecContext(ctx, `
		UPDATE store_invites
		SET uses_count = uses_count + 1
		WHERE id = $1 AND revoked_at IS NULL AND expires_at > now() AND uses_count < max_uses`, invite.ID)
	if err != nil {
		return model.User{}, fmt.Errorf("consume invite: %w", err)
	}
	if affected, err := tag.RowsAffected(); err == nil && affected == 0 {
		return model.User{}, ErrInviteInactive
	}

	if err := tx.Commit(); err != nil {
		return model.User{}, fmt.Errorf("commit redeem invite: %w", err)
	}
	return created, nil
}

func (r *PostgresInviteRepository) List(ctx context.Context, storeID string) ([]model.StoreInvite, error) {
	if storeID == "" {
		return nil, ErrStoreIDRequired
	}

	rows, err := r.db.QueryContext(ctx, `
		SELECT `+inviteColumns+`
		FROM store_invites
		WHERE store_id = $1
		ORDER BY created_at DESC`, storeID)
	if err != nil {
		return nil, fmt.Errorf("list invites: %w", err)
	}
	defer rows.Close()

	invites := make([]model.StoreInvite, 0)
	for rows.Next() {
		invite, err := scanInvite(rows)
		if err != nil {
			return nil, fmt.Errorf("scan invite: %w", err)
		}
		invites = append(invites, invite)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate invites: %w", err)
	}
	return invites, nil
}

func (r *PostgresInviteRepository) Revoke(ctx context.Context, storeID, inviteID string) (model.StoreInvite, bool, error) {
	invite, err := scanInvite(r.db.QueryRowContext(ctx, `
		UPDATE store_invites
		SET revoked_at = now()
		WHERE store_id = $1 AND id = $2
		RETURNING `+inviteColumns,
		storeID, inviteID))
	if errors.Is(err, sql.ErrNoRows) {
		return model.StoreInvite{}, false, nil
	}
	if err != nil {
		return model.StoreInvite{}, false, fmt.Errorf("revoke invite: %w", err)
	}
	return invite, true, nil
}
