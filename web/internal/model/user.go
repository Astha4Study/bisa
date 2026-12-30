package model

import "time"

// User is the domain entity. JSON tags live here because the entity is also
// the API representation for this small service.
type User struct {
	ID           string `json:"id"`
	StoreID      string `json:"-"`
	Email        string `json:"email"`
	PasswordHash string `json:"-"`
	Name         string `json:"name"`
	Avatar       string `json:"avatar"`
	Role         string `json:"role"`
	// ApprovalPinHash is the bcrypt hash of the Approval Gate PIN. It is never
	// serialized.
	ApprovalPinHash string    `json:"-"`
	IsActive        bool      `json:"is_active"`
	CreatedAt       time.Time `json:"created_at"`
	UpdatedAt       time.Time `json:"updated_at"`
}
