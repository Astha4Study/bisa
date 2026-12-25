package repository

import (
	"context"
	"errors"
	"sort"
	"strings"
	"sync"

	"github.com/google/uuid"

	"bisa/internal/model"
)

var (
	ErrStoreIDRequired = errors.New("store id is required")
	ErrDuplicateEmail  = errors.New("email already exists for store")
)

// UserRepository defines store-scoped user persistence operations.
type UserRepository interface {
	List(ctx context.Context, storeID string) ([]model.User, error)
	FindByID(ctx context.Context, storeID, id string) (model.User, bool, error)
	FindByEmail(ctx context.Context, storeID, email string) (model.User, bool, error)
	FindByEmailGlobal(ctx context.Context, email string) ([]model.User, error)
	ListApprovalPINHashes(ctx context.Context) ([]string, error)
	Create(ctx context.Context, storeID string, user model.User) (model.User, error)
	Update(ctx context.Context, storeID string, user model.User) (model.User, bool, error)
	Delete(ctx context.Context, storeID, id string) error
}

// InMemoryUserRepository is a store-scoped in-memory implementation used by tests.
type InMemoryUserRepository struct {
	mu    sync.RWMutex
	users map[string]model.User
}

func NewInMemoryUserRepository() *InMemoryUserRepository {
	return &InMemoryUserRepository{users: make(map[string]model.User)}
}

func (r *InMemoryUserRepository) List(_ context.Context, storeID string) ([]model.User, error) {
	if storeID == "" {
		return nil, ErrStoreIDRequired
	}

	r.mu.RLock()
	defer r.mu.RUnlock()

	users := make([]model.User, 0)
	for _, user := range r.users {
		if user.StoreID == storeID {
			users = append(users, user)
		}
	}
	sort.Slice(users, func(i, j int) bool {
		return users[i].CreatedAt.Before(users[j].CreatedAt)
	})
	return users, nil
}

func (r *InMemoryUserRepository) FindByID(_ context.Context, storeID, id string) (model.User, bool, error) {
	if storeID == "" {
		return model.User{}, false, ErrStoreIDRequired
	}

	r.mu.RLock()
	defer r.mu.RUnlock()

	user, ok := r.users[id]
	if !ok || user.StoreID != storeID {
		return model.User{}, false, nil
	}
	return user, true, nil
}

func (r *InMemoryUserRepository) FindByEmail(_ context.Context, storeID, email string) (model.User, bool, error) {
	if storeID == "" {
		return model.User{}, false, ErrStoreIDRequired
	}

	r.mu.RLock()
	defer r.mu.RUnlock()

	for _, user := range r.users {
		if user.StoreID == storeID && strings.EqualFold(user.Email, email) {
			return user, true, nil
		}
	}
	return model.User{}, false, nil
}

func (r *InMemoryUserRepository) FindByEmailGlobal(_ context.Context, email string) ([]model.User, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	matches := make([]model.User, 0, 1)
	for _, user := range r.users {
		if strings.EqualFold(user.Email, email) {
			matches = append(matches, user)
		}
	}
	return matches, nil
}

func (r *InMemoryUserRepository) ListApprovalPINHashes(_ context.Context) ([]string, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	hashes := make([]string, 0)
	for _, user := range r.users {
		if user.ApprovalPinHash != "" {
			hashes = append(hashes, user.ApprovalPinHash)
		}
	}
	return hashes, nil
}

func (r *InMemoryUserRepository) Create(_ context.Context, storeID string, user model.User) (model.User, error) {
	if storeID == "" {
		return model.User{}, ErrStoreIDRequired
	}
	if user.StoreID != "" && user.StoreID != storeID {
		return model.User{}, errors.New("user store does not match repository scope")
	}
	user.StoreID = storeID
	if user.ID == "" {
		user.ID = uuid.NewString()
	}

	r.mu.Lock()
	defer r.mu.Unlock()
	for _, existing := range r.users {
		if existing.StoreID == storeID && strings.EqualFold(existing.Email, user.Email) {
			return model.User{}, ErrDuplicateEmail
		}
	}
	r.users[user.ID] = user
	return user, nil
}

func (r *InMemoryUserRepository) Update(_ context.Context, storeID string, user model.User) (model.User, bool, error) {
	if storeID == "" {
		return model.User{}, false, ErrStoreIDRequired
	}

	r.mu.Lock()
	defer r.mu.Unlock()
	existing, ok := r.users[user.ID]
	if !ok || existing.StoreID != storeID {
		return model.User{}, false, nil
	}
	if user.StoreID != "" && user.StoreID != storeID {
		return model.User{}, false, errors.New("user store does not match repository scope")
	}
	user.StoreID = storeID
	r.users[user.ID] = user
	return user, true, nil
}

func (r *InMemoryUserRepository) Delete(_ context.Context, storeID, id string) error {
	if storeID == "" {
		return ErrStoreIDRequired
	}

	r.mu.Lock()
	defer r.mu.Unlock()
	if user, ok := r.users[id]; ok && user.StoreID == storeID {
		delete(r.users, id)
	}
	return nil
}
