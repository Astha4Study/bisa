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
	FindByID(ctx context.Context, sessionID string) (model.Session, bool, error)
	ListActiveByUser(ctx context.Context, storeID, userID string) ([]model.Session, error)
	SetDevice(ctx context.Context, sessionID, name, kind string) error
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
	if session.DeviceType == "" {
		session.DeviceType = "web"
	}
	if session.LastSeenAt.IsZero() {
		session.LastSeenAt = time.Now().UTC()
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

func (r *InMemorySessionRepository) FindByID(_ context.Context, sessionID string) (model.Session, bool, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	for _, session := range r.sessions {
		if session.ID == sessionID {
			return session, true, nil
		}
	}
	return model.Session{}, false, nil
}

func (r *InMemorySessionRepository) ListActiveByUser(_ context.Context, storeID, userID string) ([]model.Session, error) {
	now := time.Now().UTC()
	r.mu.RLock()
	defer r.mu.RUnlock()
	list := make([]model.Session, 0)
	for _, session := range r.sessions {
		if session.StoreID == storeID && session.UserID == userID && session.Active(now) {
			list = append(list, session)
		}
	}
	return list, nil
}

func (r *InMemorySessionRepository) SetDevice(_ context.Context, sessionID, name, kind string) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	for key, session := range r.sessions {
		if session.ID == sessionID {
			session.DeviceName = name
			session.DeviceType = kind
			session.LastSeenAt = time.Now().UTC()
			r.sessions[key] = session
			return nil
		}
	}
	return ErrSessionNotFound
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
		INSERT INTO auth_sessions (store_id, user_id, token_hash, user_agent, ip_address, expires_at, device_type, last_seen_at)
		VALUES ($1, $2, $3, $4, $5, $6, COALESCE(NULLIF($7, ''), 'web'), now())
		RETURNING id::text, created_at`,
		session.StoreID,
		session.UserID,
		hashSessionToken(token),
		userAgent,
		ipAddress,
		session.ExpiresAt,
		session.DeviceType,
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
		       COALESCE(device_name, ''), COALESCE(device_type, 'web'),
		       COALESCE(user_agent, ''), COALESCE(host(ip_address), ''),
		       expires_at, revoked_at, last_seen_at, created_at
		FROM auth_sessions
		WHERE token_hash = $1`, hashSessionToken(token),
	).Scan(
		&session.ID,
		&session.StoreID,
		&session.UserID,
		&session.DeviceName,
		&session.DeviceType,
		&userAgent,
		&ipAddress,
		&session.ExpiresAt,
		&session.RevokedAt,
		&session.LastSeenAt,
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

func (r *PostgresSessionRepository) FindByID(ctx context.Context, sessionID string) (model.Session, bool, error) {
	var session model.Session
	var userAgent, ipAddress sql.NullString
	err := r.db.QueryRowContext(ctx, `
		SELECT id::text, store_id::text, user_id::text,
		       COALESCE(device_name, ''), COALESCE(device_type, 'web'),
		       COALESCE(user_agent, ''), COALESCE(host(ip_address), ''),
		       expires_at, revoked_at, last_seen_at, created_at
		FROM auth_sessions
		WHERE id = $1`, sessionID,
	).Scan(
		&session.ID, &session.StoreID, &session.UserID,
		&session.DeviceName, &session.DeviceType, &userAgent, &ipAddress,
		&session.ExpiresAt, &session.RevokedAt, &session.LastSeenAt, &session.CreatedAt,
	)
	if errors.Is(err, sql.ErrNoRows) {
		return model.Session{}, false, nil
	}
	if err != nil {
		return model.Session{}, false, fmt.Errorf("find session by id: %w", err)
	}
	session.UserAgent = userAgent.String
	session.IPAddress = ipAddress.String
	return session, true, nil
}

func (r *PostgresSessionRepository) ListActiveByUser(ctx context.Context, storeID, userID string) ([]model.Session, error) {
	rows, err := r.db.QueryContext(ctx, `
		SELECT id::text, store_id::text, user_id::text,
		       COALESCE(device_name, ''), COALESCE(device_type, 'web'),
		       COALESCE(user_agent, ''), COALESCE(host(ip_address), ''),
		       expires_at, revoked_at, last_seen_at, created_at
		FROM auth_sessions
		WHERE store_id = $1 AND user_id = $2
		  AND revoked_at IS NULL AND expires_at > now()
		ORDER BY last_seen_at DESC`, storeID, userID)
	if err != nil {
		return nil, fmt.Errorf("list sessions: %w", err)
	}
	defer rows.Close()
	list := make([]model.Session, 0)
	for rows.Next() {
		var session model.Session
		var userAgent, ipAddress sql.NullString
		if err := rows.Scan(
			&session.ID, &session.StoreID, &session.UserID,
			&session.DeviceName, &session.DeviceType, &userAgent, &ipAddress,
			&session.ExpiresAt, &session.RevokedAt, &session.LastSeenAt, &session.CreatedAt,
		); err != nil {
			return nil, fmt.Errorf("scan session: %w", err)
		}
		session.UserAgent = userAgent.String
		session.IPAddress = ipAddress.String
		list = append(list, session)
	}
	return list, rows.Err()
}

func (r *PostgresSessionRepository) SetDevice(ctx context.Context, sessionID, name, kind string) error {
	result, err := r.db.ExecContext(ctx, `
		UPDATE auth_sessions
		SET device_name = $2, device_type = $3, last_seen_at = now()
		WHERE id = $1`, sessionID, name, kind)
	if err != nil {
		return fmt.Errorf("set device: %w", err)
	}
	affected, err := result.RowsAffected()
	if err == nil && affected == 0 {
		return ErrSessionNotFound
	}
	return nil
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
