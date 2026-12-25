package service

import (
	"context"
	"errors"
	"strings"

	"bisa/internal/model"
	"bisa/internal/repository"
)

var (
	ErrStoreNotFound        = errors.New("store not found")
	ErrStoreNameRequired    = errors.New("store name is required")
	ErrStoreTypeInvalid     = errors.New("store type must be ritel or jasa")
	ErrStoreAddressRequired = errors.New("store address is required")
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
	storeType = strings.ToLower(strings.TrimSpace(storeType))
	address = strings.TrimSpace(address)
	if name == "" {
		return model.Store{}, ErrStoreNameRequired
	}
	if storeType != "ritel" && storeType != "jasa" {
		return model.Store{}, ErrStoreTypeInvalid
	}
	if address == "" {
		return model.Store{}, ErrStoreAddressRequired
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
