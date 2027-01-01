package model

import "time"

// MagicLinkToken is a single-use login token sent by email. Only the hash is
// persisted in magic_link_tokens.token_hash.
type MagicLinkToken struct {
	ID        string     `json:"id"`
	Email     string     `json:"email"`
	ExpiresAt time.Time  `json:"expires_at"`
	UsedAt    *time.Time `json:"used_at,omitempty"`
	CreatedAt time.Time  `json:"created_at"`
}
