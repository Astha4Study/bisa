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
)

// Reason codes returned by EmailVerificationRepository.Consume when a token
// cannot be used. An empty reason means the token was valid and consumed.
const (
	VerificationInvalid = "invalid"
	VerificationExpired = "expired"
	VerificationUsed    = "used"
)

// EmailVerificationRepository stores single-use email verification tokens.
// Tokens are opaque random strings; only their SHA-256 hash is persisted.
type EmailVerificationRepository interface {
	Create(ctx context.Context, email, token string, expiresAt time.Time) error
	// Consume marks the token as used and returns the email it belongs to.
	// reason is empty on success, or one of VerificationInvalid/Expired/Used.
	Consume(ctx context.Context, token string, now time.Time) (email string, reason string, err error)
	// HasPending reports whether the email still has a usable token.
	HasPending(ctx context.Context, email string, now time.Time) (bool, error)
}

func hashVerificationToken(token string) []byte {
	sum := sha256.Sum256([]byte(token))
	return sum[:]
}

type verificationRecord struct {
	email     string
	token     string
	expiresAt time.Time
	usedAt    *time.Time
}

// InMemoryEmailVerificationRepository is an in-memory EmailVerificationRepository
// for tests. It keeps the raw token so tests can read it via LastTokenFor.
type InMemoryEmailVerificationRepository struct {
	mu     sync.Mutex
	tokens map[string]verificationRecord // token hash (hex) -> record
}

func NewInMemoryEmailVerificationRepository() *InMemoryEmailVerificationRepository {
	return &InMemoryEmailVerificationRepository{tokens: make(map[string]verificationRecord)}
}

func (r *InMemoryEmailVerificationRepository) Create(_ context.Context, email, token string, expiresAt time.Time) error {
	key := fmt.Sprintf("%x", hashVerificationToken(token))
	r.mu.Lock()
	defer r.mu.Unlock()
	r.tokens[key] = verificationRecord{email: email, token: token, expiresAt: expiresAt}
	return nil
}

func (r *InMemoryEmailVerificationRepository) Consume(_ context.Context, token string, now time.Time) (string, string, error) {
	key := fmt.Sprintf("%x", hashVerificationToken(token))
	r.mu.Lock()
	defer r.mu.Unlock()
	record, found := r.tokens[key]
	if !found {
		return "", VerificationInvalid, nil
	}
	if record.usedAt != nil {
		return "", VerificationUsed, nil
	}
	if !now.Before(record.expiresAt) {
		return "", VerificationExpired, nil
	}
	used := now
	record.usedAt = &used
	r.tokens[key] = record
	return record.email, "", nil
}

func (r *InMemoryEmailVerificationRepository) HasPending(_ context.Context, email string, now time.Time) (bool, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	for _, record := range r.tokens {
		if strings.EqualFold(record.email, email) && record.usedAt == nil && now.Before(record.expiresAt) {
			return true, nil
		}
	}
	return false, nil
}

// LastTokenFor returns the latest raw token stored for the email. Test helper.
func (r *InMemoryEmailVerificationRepository) LastTokenFor(email string) string {
	r.mu.Lock()
	defer r.mu.Unlock()
	token := ""
	for _, record := range r.tokens {
		if strings.EqualFold(record.email, email) {
			token = record.token
		}
	}
	return token
}

var _ EmailVerificationRepository = (*InMemoryEmailVerificationRepository)(nil)

// PostgresEmailVerificationRepository stores verification tokens in PostgreSQL.
type PostgresEmailVerificationRepository struct {
	db *sql.DB
}

func NewPostgresEmailVerificationRepository(db *sql.DB) *PostgresEmailVerificationRepository {
	return &PostgresEmailVerificationRepository{db: db}
}

var _ EmailVerificationRepository = (*PostgresEmailVerificationRepository)(nil)

func (r *PostgresEmailVerificationRepository) Create(ctx context.Context, email, token string, expiresAt time.Time) error {
	_, err := r.db.ExecContext(ctx, `
		INSERT INTO email_verification_tokens (id, email, token_hash, expires_at)
		VALUES ($1, $2, $3, $4)`,
		uuid.NewString(), email, hashVerificationToken(token), expiresAt)
	if err != nil {
		return fmt.Errorf("create email verification token: %w", err)
	}
	return nil
}

func (r *PostgresEmailVerificationRepository) Consume(ctx context.Context, token string, now time.Time) (string, string, error) {
	var id, email string
	var expiresAt time.Time
	var usedAt sql.NullTime
	err := r.db.QueryRowContext(ctx, `
		SELECT id::text, email, expires_at, used_at
		FROM email_verification_tokens
		WHERE token_hash = $1`,
		hashVerificationToken(token)).Scan(&id, &email, &expiresAt, &usedAt)
	if errors.Is(err, sql.ErrNoRows) {
		return "", VerificationInvalid, nil
	}
	if err != nil {
		return "", "", fmt.Errorf("find email verification token: %w", err)
	}
	if usedAt.Valid {
		return "", VerificationUsed, nil
	}
	if !now.Before(expiresAt) {
		return "", VerificationExpired, nil
	}

	result, err := r.db.ExecContext(ctx, `
		UPDATE email_verification_tokens
		SET used_at = $2
		WHERE id = $1 AND used_at IS NULL`,
		id, now)
	if err != nil {
		return "", "", fmt.Errorf("consume email verification token: %w", err)
	}
	if affected, err := result.RowsAffected(); err == nil && affected == 0 {
		return "", VerificationUsed, nil
	}
	return email, "", nil
}

func (r *PostgresEmailVerificationRepository) HasPending(ctx context.Context, email string, now time.Time) (bool, error) {
	var exists bool
	err := r.db.QueryRowContext(ctx, `
		SELECT EXISTS (
			SELECT 1 FROM email_verification_tokens
			WHERE lower(email) = lower($1)
			  AND used_at IS NULL
			  AND expires_at > $2
		)`, email, now).Scan(&exists)
	if err != nil {
		return false, fmt.Errorf("check pending email verification: %w", err)
	}
	return exists, nil
}
