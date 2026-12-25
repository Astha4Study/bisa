package model

import "time"

// Session is an authenticated bearer-token session (auth_sessions table).
// The raw token is never stored, only its hash.
type Session struct {
	ID        string     `json:"-"`
	StoreID   string     `json:"-"`
	UserID    string     `json:"-"`
	UserAgent string     `json:"-"`
	IPAddress string     `json:"-"`
	ExpiresAt time.Time  `json:"expires_at"`
	RevokedAt *time.Time `json:"-"`
	CreatedAt time.Time  `json:"-"`
}

// Active reports whether the session may still be used.
func (s Session) Active(now time.Time) bool {
	return s.RevokedAt == nil && now.Before(s.ExpiresAt)
}
