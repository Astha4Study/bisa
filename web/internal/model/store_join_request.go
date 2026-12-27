package model

import "time"

type StoreJoinRequest struct {
	ID           string     `json:"id"`
	StoreID      string     `json:"-"`
	UserID       string     `json:"user_id"`
	InviteID     string     `json:"invite_id"`
	Name         string     `json:"name"`
	Email        string     `json:"email"`
	Status       string     `json:"status"`
	RequestedAt  time.Time  `json:"requested_at"`
	ReviewedBy   string     `json:"reviewed_by,omitempty"`
	ReviewedAt   *time.Time `json:"reviewed_at,omitempty"`
	DecisionNote string     `json:"decision_note,omitempty"`
}
