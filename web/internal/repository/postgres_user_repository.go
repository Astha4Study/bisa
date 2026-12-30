package repository

import (
	"context"
	"database/sql"
	"errors"
	"fmt"

	"github.com/jackc/pgx/v5/pgconn"

	"bisa/internal/model"
)

// PostgresUserRepository stores users in PostgreSQL.
type PostgresUserRepository struct {
	db *sql.DB
}

func NewPostgresUserRepository(db *sql.DB) *PostgresUserRepository {
	return &PostgresUserRepository{db: db}
}

var _ UserRepository = (*PostgresUserRepository)(nil)

const userColumns = `
	id::text,
	store_id::text,
	email,
	password_hash,
	name,
	COALESCE(avatar, ''),
	role,
	COALESCE(approval_pin_hash, ''),
	COALESCE(is_active, true),
	COALESCE(created_at, now()),
	COALESCE(updated_at, now())`

type rowScanner interface {
	Scan(dest ...any) error
}

func scanUser(row rowScanner) (model.User, error) {
	var user model.User
	err := row.Scan(
		&user.ID,
		&user.StoreID,
		&user.Email,
		&user.PasswordHash,
		&user.Name,
		&user.Avatar,
		&user.Role,
		&user.ApprovalPinHash,
		&user.IsActive,
		&user.CreatedAt,
		&user.UpdatedAt,
	)
	return user, err
}

func (r *PostgresUserRepository) List(ctx context.Context, storeID string) ([]model.User, error) {
	if storeID == "" {
		return nil, ErrStoreIDRequired
	}

	rows, err := r.db.QueryContext(ctx, `
		SELECT `+userColumns+`
		FROM users
		WHERE store_id = $1
		ORDER BY created_at, id`, storeID)
	if err != nil {
		return nil, fmt.Errorf("list users: %w", err)
	}
	defer rows.Close()

	users := make([]model.User, 0)
	for rows.Next() {
		user, err := scanUser(rows)
		if err != nil {
			return nil, fmt.Errorf("scan user: %w", err)
		}
		users = append(users, user)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate users: %w", err)
	}
	return users, nil
}

func (r *PostgresUserRepository) FindByID(ctx context.Context, storeID, id string) (model.User, bool, error) {
	if storeID == "" {
		return model.User{}, false, ErrStoreIDRequired
	}

	user, err := scanUser(r.db.QueryRowContext(ctx, `
		SELECT `+userColumns+`
		FROM users
		WHERE store_id = $1 AND id = $2`, storeID, id))
	if errors.Is(err, sql.ErrNoRows) {
		return model.User{}, false, nil
	}
	if err != nil {
		return model.User{}, false, fmt.Errorf("find user by id: %w", err)
	}
	return user, true, nil
}

func (r *PostgresUserRepository) FindByEmail(ctx context.Context, storeID, email string) (model.User, bool, error) {
	if storeID == "" {
		return model.User{}, false, ErrStoreIDRequired
	}

	user, err := scanUser(r.db.QueryRowContext(ctx, `
		SELECT `+userColumns+`
		FROM users
		WHERE store_id = $1 AND lower(email) = lower($2)`, storeID, email))
	if errors.Is(err, sql.ErrNoRows) {
		return model.User{}, false, nil
	}
	if err != nil {
		return model.User{}, false, fmt.Errorf("find user by email: %w", err)
	}
	return user, true, nil
}

func (r *PostgresUserRepository) FindByEmailGlobal(ctx context.Context, email string) ([]model.User, error) {
	rows, err := r.db.QueryContext(ctx, `
		SELECT `+userColumns+`
		FROM users
		WHERE lower(email) = lower($1)
		ORDER BY created_at, id`, email)
	if err != nil {
		return nil, fmt.Errorf("find users by email: %w", err)
	}
	defer rows.Close()

	users := make([]model.User, 0, 1)
	for rows.Next() {
		user, err := scanUser(rows)
		if err != nil {
			return nil, fmt.Errorf("scan user: %w", err)
		}
		users = append(users, user)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate users: %w", err)
	}
	return users, nil
}

func (r *PostgresUserRepository) ListApprovalPINHashes(ctx context.Context) ([]string, error) {
	rows, err := r.db.QueryContext(ctx, `
		SELECT approval_pin_hash
		FROM users
		WHERE approval_pin_hash IS NOT NULL AND approval_pin_hash <> ''`)
	if err != nil {
		return nil, fmt.Errorf("list approval pin hashes: %w", err)
	}
	defer rows.Close()

	hashes := make([]string, 0)
	for rows.Next() {
		var hash string
		if err := rows.Scan(&hash); err != nil {
			return nil, fmt.Errorf("scan approval pin hash: %w", err)
		}
		hashes = append(hashes, hash)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate approval pin hashes: %w", err)
	}
	return hashes, nil
}

func (r *PostgresUserRepository) Create(ctx context.Context, storeID string, user model.User) (model.User, error) {
	if storeID == "" {
		return model.User{}, ErrStoreIDRequired
	}
	if user.StoreID != "" && user.StoreID != storeID {
		return model.User{}, errors.New("user store does not match repository scope")
	}
	user.StoreID = storeID
	if user.Role == "" {
		user.Role = "owner"
	}

	created, err := scanUser(r.db.QueryRowContext(ctx, `
		INSERT INTO users (store_id, email, password_hash, name, avatar, role, approval_pin_hash, is_active)
		VALUES ($1, $2, $3, $4, $5, $6, NULLIF($7, ''), $8)
		RETURNING `+userColumns,
		user.StoreID,
		user.Email,
		user.PasswordHash,
		user.Name,
		user.Avatar,
		user.Role,
		user.ApprovalPinHash,
		user.IsActive,
	))
	if err != nil {
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == "23505" {
			return model.User{}, ErrDuplicateEmail
		}
		return model.User{}, fmt.Errorf("create user: %w", err)
	}
	return created, nil
}

func (r *PostgresUserRepository) Update(ctx context.Context, storeID string, user model.User) (model.User, bool, error) {
	if storeID == "" {
		return model.User{}, false, ErrStoreIDRequired
	}
	if user.StoreID != "" && user.StoreID != storeID {
		return model.User{}, false, errors.New("user store does not match repository scope")
	}

	updated, err := scanUser(r.db.QueryRowContext(ctx, `
		UPDATE users
		SET email = $3,
		    name = $4,
		    avatar = $5,
		    password_hash = CASE WHEN $6 = '' THEN password_hash ELSE $6 END,
		    role = $7,
		    approval_pin_hash = CASE WHEN $9 = '' THEN approval_pin_hash ELSE $9 END,
		    is_active = $8,
		    updated_at = now()
		WHERE store_id = $1 AND id = $2
		RETURNING `+userColumns,
		storeID,
		user.ID,
		user.Email,
		user.Name,
		user.Avatar,
		user.PasswordHash,
		user.Role,
		user.IsActive,
		user.ApprovalPinHash,
	))
	if errors.Is(err, sql.ErrNoRows) {
		return model.User{}, false, nil
	}
	if err != nil {
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == "23505" {
			return model.User{}, false, ErrDuplicateEmail
		}
		return model.User{}, false, fmt.Errorf("update user: %w", err)
	}
	return updated, true, nil
}

func (r *PostgresUserRepository) Delete(ctx context.Context, storeID, id string) error {
	if storeID == "" {
		return ErrStoreIDRequired
	}
	_, err := r.db.ExecContext(ctx, `DELETE FROM users WHERE store_id = $1 AND id = $2`, storeID, id)
	if err != nil {
		return fmt.Errorf("delete user: %w", err)
	}
	return nil
}
