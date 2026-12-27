package model

import "time"

// Session is an authenticated bearer-token session (auth_sessions table).
// The raw token is never stored, only its hash.
type Session struct {
	ID         string     `json:"id"`
	StoreID    string     `json:"-"`
	UserID     string     `json:"-"`
	DeviceName string     `json:"device_name"`
	DeviceType string     `json:"device_type"`
	UserAgent  string     `json:"user_agent"`
	IPAddress  string     `json:"ip_address"`
	LastSeenAt time.Time  `json:"last_seen_at"`
	ExpiresAt  time.Time  `json:"expires_at"`
	RevokedAt  *time.Time `json:"-"`
	CreatedAt  time.Time  `json:"created_at"`
}

// Active reports whether the session may still be used.
func (s Session) Active(now time.Time) bool {
	return s.RevokedAt == nil && now.Before(s.ExpiresAt)
}
