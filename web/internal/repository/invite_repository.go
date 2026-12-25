package repository

import (
	"context"
	"crypto/sha256"
	"database/sql"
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
	ErrInviteNotFound = errors.New("invite not found")
	ErrInviteInactive = errors.New("invite is expired, revoked, or exhausted")
	ErrInviteExists   = errors.New("invite code already exists")
)

// InviteRepository defines store-scoped invite persistence. Codes are stored
// only as SHA-256 hashes, matching store_invites.code_hash.
type InviteRepository interface {
	Create(ctx context.Context, invite model.StoreInvite, code string) (model.StoreInvite, error)
	FindByCode(ctx context.Context, code string) (model.StoreInvite, bool, error)
	Consume(ctx context.Context, inviteID string) error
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
	mu      sync.RWMutex
	invites map[string]model.StoreInvite
	hashes  map[string]string // code hash -> invite ID
}

func NewInMemoryInviteRepository() *InMemoryInviteRepository {
	return &InMemoryInviteRepository{
		invites: make(map[string]model.StoreInvite),
		hashes:  make(map[string]string),
	}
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
	expires_at,
	max_uses,
	uses_count,
	revoked_at,
	created_at`

func scanInvite(row rowScanner) (model.StoreInvite, error) {
	var invite model.StoreInvite
	err := row.Scan(
		&invite.ID,
		&invite.StoreID,
		&invite.CreatedBy,
		&invite.ExpiresAt,
		&invite.MaxUses,
		&invite.UsesCount,
		&invite.RevokedAt,
		&invite.CreatedAt,
	)
	return invite, err
}

func (r *PostgresInviteRepository) Create(ctx context.Context, invite model.StoreInvite, code string) (model.StoreInvite, error) {
	if invite.MaxUses <= 0 {
		invite.MaxUses = 1
	}

	created, err := scanInvite(r.db.QueryRowContext(ctx, `
		INSERT INTO store_invites (store_id, code_hash, created_by, expires_at, max_uses)
		VALUES ($1, $2, $3, $4, $5)
		RETURNING `+inviteColumns,
		invite.StoreID,
		[]byte(HashInviteCode(code)),
		invite.CreatedBy,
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
