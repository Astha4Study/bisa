package model

import "time"

// Permission is a global capability key (permissions table).
type Permission struct {
	Key         string `json:"key"`
	Description string `json:"description"`
}

// Role is a store-scoped RBAC role (store_roles table).
type Role struct {
	ID          string    `json:"id"`
	StoreID     string    `json:"-"`
	Name        string    `json:"name"`
	Description string    `json:"description"`
	IsSystem    bool      `json:"is_system"`
	CreatedBy   string    `json:"-"`
	CreatedAt   time.Time `json:"created_at"`
	Permissions []string  `json:"permissions"`
}
