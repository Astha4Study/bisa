package service

import (
	"context"
	"errors"
	"strings"

	"bisa/internal/model"
	"bisa/internal/repository"
)

var (
	ErrStoreNotFound     = errors.New("store not found")
	ErrStoreNameRequired = errors.New("store name is required")
)

// StoreService handles store profile settings.
type StoreService interface {
	UpdateName(ctx context.Context, storeID, name string) (model.Store, error)
}

type storeService struct {
	stores repository.StoreRepository
}

func NewStoreService(stores repository.StoreRepository) StoreService {
	return &storeService{stores: stores}
}

func (s *storeService) UpdateName(ctx context.Context, storeID, name string) (model.Store, error) {
	name = strings.TrimSpace(name)
	if name == "" {
		return model.Store{}, ErrStoreNameRequired
	}
	store, ok, err := s.stores.UpdateName(ctx, storeID, name)
	if err != nil {
		return model.Store{}, err
	}
	if !ok {
		return model.Store{}, ErrStoreNotFound
	}
	return store, nil
}
