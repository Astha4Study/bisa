package repository

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/base64"
	"errors"
	"fmt"
	"sync"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgconn"

	"bisa/internal/model"
)

var ErrSessionNotFound = errors.New("session not found")

// SessionRepository stores bearer-token sessions. Tokens are opaque random
// strings; only their SHA-256 hash is persisted.
type SessionRepository interface {
	Create(ctx context.Context, session model.Session) (string, model.Session, error)
	FindByToken(ctx context.Context, token string) (model.Session, bool, error)
	Revoke(ctx context.Context, sessionID string) error
}

// NewSessionToken returns a URL-safe random token with 256 bits of entropy.
func NewSessionToken() (string, error) {
	buf := make([]byte, 32)
	if _, err := rand.Read(buf); err != nil {
		return "", fmt.Errorf("generate session token: %w", err)
	}
	return base64.RawURLEncoding.EncodeToString(buf), nil
}

func hashSessionToken(token string) []byte {
	sum := sha256.Sum256([]byte(token))
	return sum[:]
}

// InMemorySessionRepository is an in-memory SessionRepository for tests.
type InMemorySessionRepository struct {
	mu       sync.RWMutex
	sessions map[string]model.Session // token hash (hex) -> session
}

func NewInMemorySessionRepository() *InMemorySessionRepository {
	return &InMemorySessionRepository{sessions: make(map[string]model.Session)}
}

func (r *InMemorySessionRepository) Create(_ context.Context, session model.Session) (string, model.Session, error) {
	token, err := NewSessionToken()
	if err != nil {
		return "", model.Session{}, err
	}
	key := fmt.Sprintf("%x", hashSessionToken(token))

	if session.ID == "" {
		session.ID = uuid.NewString()
	}

	r.mu.Lock()
	defer r.mu.Unlock()

	r.sessions[key] = session
	return token, session, nil
}

func (r *InMemorySessionRepository) FindByToken(_ context.Context, token string) (model.Session, bool, error) {
	key := fmt.Sprintf("%x", hashSessionToken(token))

	r.mu.RLock()
	defer r.mu.RUnlock()

	session, ok := r.sessions[key]
	return session, ok, nil
}

func (r *InMemorySessionRepository) Revoke(_ context.Context, sessionID string) error {
	r.mu.Lock()
	defer r.mu.Unlock()

	for key, session := range r.sessions {
		if session.ID == sessionID {
			now := time.Now().UTC()
			session.RevokedAt = &now
			r.sessions[key] = session
		}
	}
	return nil
}

var _ SessionRepository = (*InMemorySessionRepository)(nil)

// PostgresSessionRepository stores sessions in PostgreSQL.
type PostgresSessionRepository struct {
	db *sql.DB
}

func NewPostgresSessionRepository(db *sql.DB) *PostgresSessionRepository {
	return &PostgresSessionRepository{db: db}
}

var _ SessionRepository = (*PostgresSessionRepository)(nil)

func (r *PostgresSessionRepository) Create(ctx context.Context, session model.Session) (string, model.Session, error) {
	token, err := NewSessionToken()
	if err != nil {
		return "", model.Session{}, err
	}

	var userAgent any
	if session.UserAgent != "" {
		userAgent = session.UserAgent
	}
	var ipAddress any
	if session.IPAddress != "" {
		ipAddress = session.IPAddress
	}

	err = r.db.QueryRowContext(ctx, `
		INSERT INTO auth_sessions (store_id, user_id, token_hash, user_agent, ip_address, expires_at)
		VALUES ($1, $2, $3, $4, $5, $6)
		RETURNING id::text, created_at`,
		session.StoreID,
		session.UserID,
		hashSessionToken(token),
		userAgent,
		ipAddress,
		session.ExpiresAt,
	).Scan(&session.ID, &session.CreatedAt)
	if err != nil {
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == "23503" {
			return "", model.Session{}, ErrAssignmentNotIn
		}
		return "", model.Session{}, fmt.Errorf("create session: %w", err)
	}
	return token, session, nil
}

func (r *PostgresSessionRepository) FindByToken(ctx context.Context, token string) (model.Session, bool, error) {
	var session model.Session
	var userAgent, ipAddress sql.NullString

	err := r.db.QueryRowContext(ctx, `
		SELECT id::text, store_id::text, user_id::text,
		       COALESCE(user_agent, ''), COALESCE(host(ip_address), ''),
		       expires_at, revoked_at, created_at
		FROM auth_sessions
		WHERE token_hash = $1`, hashSessionToken(token),
	).Scan(
		&session.ID,
		&session.StoreID,
		&session.UserID,
		&userAgent,
		&ipAddress,
		&session.ExpiresAt,
		&session.RevokedAt,
		&session.CreatedAt,
	)
	if errors.Is(err, sql.ErrNoRows) {
		return model.Session{}, false, nil
	}
	if err != nil {
		return model.Session{}, false, fmt.Errorf("find session: %w", err)
	}
	session.UserAgent = userAgent.String
	session.IPAddress = ipAddress.String
	return session, true, nil
}

func (r *PostgresSessionRepository) Revoke(ctx context.Context, sessionID string) error {
	if _, err := r.db.ExecContext(ctx, `
		UPDATE auth_sessions
		SET revoked_at = now()
		WHERE id = $1 AND revoked_at IS NULL`, sessionID); err != nil {
		return fmt.Errorf("revoke session: %w", err)
	}
	return nil
}
