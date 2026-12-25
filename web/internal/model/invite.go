package model

import "time"

// StoreInvite describes a workspace invite. The raw code is never stored; only
// its hash lives in store_invites.code_hash.
type StoreInvite struct {
	ID          string     `json:"id"`
	StoreID     string     `json:"-"`
	CreatedBy   string     `json:"created_by"`
	Email       string     `json:"email,omitempty"`
	Permissions []string   `json:"permissions"`
	ExpiresAt   time.Time  `json:"expires_at"`
	MaxUses     int        `json:"max_uses"`
	UsesCount   int        `json:"uses_count"`
	RevokedAt   *time.Time `json:"revoked_at,omitempty"`
	CreatedAt   time.Time  `json:"created_at"`
}

// Active reports whether the invite can still be redeemed at the given time.
func (i StoreInvite) Active(now time.Time) bool {
	return i.RevokedAt == nil && now.Before(i.ExpiresAt) && i.UsesCount < i.MaxUses
}
