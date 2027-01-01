package repository

import (
	"context"
	"crypto/sha256"
	"database/sql"
	"errors"
	"fmt"
	"sync"
	"time"

	"github.com/google/uuid"
)

// Reason codes returned by MagicLinkRepository.Consume when a token cannot be
// used. An empty reason means the token was valid and consumed.
const (
	MagicLinkInvalid = "invalid"
	MagicLinkExpired = "expired"
	MagicLinkUsed    = "used"
)

// MagicLinkRepository stores single-use email login tokens. Tokens are opaque
// random strings; only their SHA-256 hash is persisted.
type MagicLinkRepository interface {
	Create(ctx context.Context, email, token string, expiresAt time.Time) error
	// Consume marks the token as used and returns the email it belongs to.
	// reason is empty on success, or one of MagicLinkInvalid/Expired/Used.
	Consume(ctx context.Context, token string, now time.Time) (email string, reason string, err error)
}

func hashMagicLinkToken(token string) []byte {
	sum := sha256.Sum256([]byte(token))
	return sum[:]
}

type magicLinkRecord struct {
	email     string
	expiresAt time.Time
	usedAt    *time.Time
}

// InMemoryMagicLinkRepository is an in-memory MagicLinkRepository for tests.
type InMemoryMagicLinkRepository struct {
	mu     sync.Mutex
	tokens map[string]magicLinkRecord // token hash (hex) -> record
}

func NewInMemoryMagicLinkRepository() *InMemoryMagicLinkRepository {
	return &InMemoryMagicLinkRepository{tokens: make(map[string]magicLinkRecord)}
}

func (r *InMemoryMagicLinkRepository) Create(_ context.Context, email, token string, expiresAt time.Time) error {
	key := fmt.Sprintf("%x", hashMagicLinkToken(token))
	r.mu.Lock()
	defer r.mu.Unlock()
	r.tokens[key] = magicLinkRecord{email: email, expiresAt: expiresAt}
	return nil
}

func (r *InMemoryMagicLinkRepository) Consume(_ context.Context, token string, now time.Time) (string, string, error) {
	key := fmt.Sprintf("%x", hashMagicLinkToken(token))
	r.mu.Lock()
	defer r.mu.Unlock()
	record, found := r.tokens[key]
	if !found {
		return "", MagicLinkInvalid, nil
	}
	if record.usedAt != nil {
		return "", MagicLinkUsed, nil
	}
	if !now.Before(record.expiresAt) {
		return "", MagicLinkExpired, nil
	}
	used := now
	record.usedAt = &used
	r.tokens[key] = record
	return record.email, "", nil
}

var _ MagicLinkRepository = (*InMemoryMagicLinkRepository)(nil)

// PostgresMagicLinkRepository stores magic link tokens in PostgreSQL.
type PostgresMagicLinkRepository struct {
	db *sql.DB
}

func NewPostgresMagicLinkRepository(db *sql.DB) *PostgresMagicLinkRepository {
	return &PostgresMagicLinkRepository{db: db}
}

var _ MagicLinkRepository = (*PostgresMagicLinkRepository)(nil)

func (r *PostgresMagicLinkRepository) Create(ctx context.Context, email, token string, expiresAt time.Time) error {
	_, err := r.db.ExecContext(ctx, `
		INSERT INTO magic_link_tokens (id, email, token_hash, expires_at)
		VALUES ($1, $2, $3, $4)`,
		uuid.NewString(), email, hashMagicLinkToken(token), expiresAt)
	if err != nil {
		return fmt.Errorf("create magic link token: %w", err)
	}
	return nil
}

func (r *PostgresMagicLinkRepository) Consume(ctx context.Context, token string, now time.Time) (string, string, error) {
	var id, email string
	var expiresAt time.Time
	var usedAt sql.NullTime
	err := r.db.QueryRowContext(ctx, `
		SELECT id::text, email, expires_at, used_at
		FROM magic_link_tokens
		WHERE token_hash = $1`,
		hashMagicLinkToken(token)).Scan(&id, &email, &expiresAt, &usedAt)
	if errors.Is(err, sql.ErrNoRows) {
		return "", MagicLinkInvalid, nil
	}
	if err != nil {
		return "", "", fmt.Errorf("find magic link token: %w", err)
	}
	if usedAt.Valid {
		return "", MagicLinkUsed, nil
	}
	if !now.Before(expiresAt) {
		return "", MagicLinkExpired, nil
	}

	result, err := r.db.ExecContext(ctx, `
		UPDATE magic_link_tokens
		SET used_at = $2
		WHERE id = $1 AND used_at IS NULL`,
		id, now)
	if err != nil {
		return "", "", fmt.Errorf("consume magic link token: %w", err)
	}
	if affected, err := result.RowsAffected(); err == nil && affected == 0 {
		return "", MagicLinkUsed, nil
	}
	return email, "", nil
}
