package repository

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"sync"
	"time"

	"github.com/google/uuid"

	"bisa/internal/model"
)

var ErrStoreNotFound = errors.New("store not found")

var ErrDuplicateSlug = errors.New("store slug already exists")

// StoreRepository defines store (workspace) persistence operations.
type StoreRepository interface {
	Create(ctx context.Context, store model.Store) (model.Store, error)
	FindByID(ctx context.Context, id string) (model.Store, bool, error)
	FindBySlug(ctx context.Context, slug string) (model.Store, bool, error)
	EnsureBySlug(ctx context.Context, name, slug string) (model.Store, error)
	UpdateProfile(ctx context.Context, id, name, storeType, address string) (model.Store, bool, error)
}

// InMemoryStoreRepository is an in-memory StoreRepository used by tests.
type InMemoryStoreRepository struct {
	mu     sync.RWMutex
	stores map[string]model.Store
}

func NewInMemoryStoreRepository() *InMemoryStoreRepository {
	return &InMemoryStoreRepository{stores: make(map[string]model.Store)}
}

func (r *InMemoryStoreRepository) Create(_ context.Context, store model.Store) (model.Store, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	if store.ID == "" {
		store.ID = uuid.NewString()
	}
	if store.Plan == "" {
		store.Plan = "free"
	}
	now := time.Now().UTC()
	if store.CreatedAt.IsZero() {
		store.CreatedAt = now
	}
	if store.UpdatedAt.IsZero() {
		store.UpdatedAt = now
	}
	for _, existing := range r.stores {
		if existing.Slug == store.Slug {
			return model.Store{}, ErrDuplicateSlug
		}
	}
	r.stores[store.ID] = store
	return store, nil
}

func (r *InMemoryStoreRepository) FindByID(_ context.Context, id string) (model.Store, bool, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	store, ok := r.stores[id]
	return store, ok, nil
}

func (r *InMemoryStoreRepository) FindBySlug(_ context.Context, slug string) (model.Store, bool, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	for _, store := range r.stores {
		if store.Slug == slug {
			return store, true, nil
		}
	}
	return model.Store{}, false, nil
}

func (r *InMemoryStoreRepository) EnsureBySlug(ctx context.Context, name, slug string) (model.Store, error) {
	store, ok, err := r.FindBySlug(ctx, slug)
	if err != nil {
		return model.Store{}, err
	}
	if ok {
		return store, nil
	}
	return r.Create(ctx, model.Store{Name: name, Slug: slug})
}

func (r *InMemoryStoreRepository) UpdateProfile(_ context.Context, id, name, storeType, address string) (model.Store, bool, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	store, ok := r.stores[id]
	if !ok {
		return model.Store{}, false, nil
	}
	store.Name = name
	store.Type = storeType
	store.Address = address
	store.UpdatedAt = time.Now().UTC()
	r.stores[id] = store
	return store, true, nil
}

var _ StoreRepository = (*InMemoryStoreRepository)(nil)

// PostgresStoreRepository stores stores in PostgreSQL.
type PostgresStoreRepository struct {
	db *sql.DB
}

func NewPostgresStoreRepository(db *sql.DB) *PostgresStoreRepository {
	return &PostgresStoreRepository{db: db}
}

var _ StoreRepository = (*PostgresStoreRepository)(nil)

const storeColumns = `
	id::text,
	name,
	slug,
	COALESCE(type, ''),
	COALESCE(address, ''),
	COALESCE(plan, 'free'),
	COALESCE(created_at, now()),
	COALESCE(updated_at, now())`

func scanStore(row rowScanner) (model.Store, error) {
	var store model.Store
	err := row.Scan(
		&store.ID,
		&store.Name,
		&store.Slug,
		&store.Type,
		&store.Address,
		&store.Plan,
		&store.CreatedAt,
		&store.UpdatedAt,
	)
	return store, err
}

func (r *PostgresStoreRepository) Create(ctx context.Context, store model.Store) (model.Store, error) {
	if store.Plan == "" {
		store.Plan = "free"
	}

	created, err := scanStore(r.db.QueryRowContext(ctx, `
		INSERT INTO stores (name, slug, type, address, plan)
		VALUES ($1, $2, NULLIF($3, ''), NULLIF($4, ''), $5)
		RETURNING `+storeColumns,
		store.Name,
		store.Slug,
		store.Type,
		store.Address,
		store.Plan,
	))
	if err != nil {
		return model.Store{}, fmt.Errorf("create store: %w", err)
	}
	return created, nil
}

func (r *PostgresStoreRepository) FindByID(ctx context.Context, id string) (model.Store, bool, error) {
	store, err := scanStore(r.db.QueryRowContext(ctx, `
		SELECT `+storeColumns+`
		FROM stores
		WHERE id = $1`, id))
	if errors.Is(err, sql.ErrNoRows) {
		return model.Store{}, false, nil
	}
	if err != nil {
		return model.Store{}, false, fmt.Errorf("find store by id: %w", err)
	}
	return store, true, nil
}

func (r *PostgresStoreRepository) FindBySlug(ctx context.Context, slug string) (model.Store, bool, error) {
	store, err := scanStore(r.db.QueryRowContext(ctx, `
		SELECT `+storeColumns+`
		FROM stores
		WHERE slug = $1`, slug))
	if errors.Is(err, sql.ErrNoRows) {
		return model.Store{}, false, nil
	}
	if err != nil {
		return model.Store{}, false, fmt.Errorf("find store by slug: %w", err)
	}
	return store, true, nil
}

func (r *PostgresStoreRepository) EnsureBySlug(ctx context.Context, name, slug string) (model.Store, error) {
	store, err := scanStore(r.db.QueryRowContext(ctx, `
		INSERT INTO stores (name, slug)
		VALUES ($1, $2)
		ON CONFLICT (slug) DO UPDATE SET updated_at = now()
		RETURNING `+storeColumns,
		name,
		slug,
	))
	if err != nil {
		return model.Store{}, fmt.Errorf("ensure store: %w", err)
	}
	return store, nil
}

func (r *PostgresStoreRepository) UpdateProfile(ctx context.Context, id, name, storeType, address string) (model.Store, bool, error) {
	store, err := scanStore(r.db.QueryRowContext(ctx, `
		UPDATE stores
		SET name = $2, type = NULLIF($3, ''), address = NULLIF($4, ''), updated_at = now()
		WHERE id = $1
		RETURNING `+storeColumns,
		id, name, storeType, address))
	if errors.Is(err, sql.ErrNoRows) {
		return model.Store{}, false, nil
	}
	if err != nil {
		return model.Store{}, false, fmt.Errorf("update store profile: %w", err)
	}
	return store, true, nil
}
