package service

import (
	"context"
	"errors"
	"strings"
	"unicode/utf8"

	"bisa/internal/model"
	"bisa/internal/repository"
)

var (
	ErrStoreNotFound       = errors.New("store not found")
	ErrStoreNameRequired   = errors.New("store name is required")
	ErrStoreTypeRequired   = errors.New("store type is required")
	ErrStoreTypeTooLong    = errors.New("store type must be at most 100 characters")
	ErrStoreAddressTooLong = errors.New("store address must be at most 500 characters")
)

// StoreService handles store profile settings.
type StoreService interface {
	UpdateProfile(ctx context.Context, storeID, name, storeType, address string) (model.Store, error)
}

type storeService struct {
	stores repository.StoreRepository
}

func NewStoreService(stores repository.StoreRepository) StoreService {
	return &storeService{stores: stores}
}

func (s *storeService) UpdateProfile(ctx context.Context, storeID, name, storeType, address string) (model.Store, error) {
	name = strings.TrimSpace(name)
	storeType = strings.TrimSpace(storeType)
	address = strings.TrimSpace(address)
	if name == "" {
		return model.Store{}, ErrStoreNameRequired
	}
	if storeType == "" {
		return model.Store{}, ErrStoreTypeRequired
	}
	if utf8.RuneCountInString(storeType) > 100 {
		return model.Store{}, ErrStoreTypeTooLong
	}
	if utf8.RuneCountInString(address) > 500 {
		return model.Store{}, ErrStoreAddressTooLong
	}
	store, ok, err := s.stores.UpdateProfile(ctx, storeID, name, storeType, address)
	if err != nil {
		return model.Store{}, err
	}
	if !ok {
		return model.Store{}, ErrStoreNotFound
	}
	return store, nil
}
