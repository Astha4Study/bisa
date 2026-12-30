package model

import "time"

// DesktopSource is one local file registered by a desktop client. It always
// belongs to a store so accounts can never see another workspace's files.
type DesktopSource struct {
	ID        string    `json:"id"`
	StoreID   string    `json:"-"`
	Folder    string    `json:"folder"`
	FileName  string    `json:"file_name"`
	FilePath  string    `json:"file_path"`
	Kind      string    `json:"kind"`
	Schema    string    `json:"schema"`
	Rows      int64     `json:"rows"`
	Enabled   bool      `json:"enabled"`
	UpdatedAt time.Time `json:"updated_at"`
}

// DesktopSyncLog is one sync event reported by a desktop client for a store.
type DesktopSyncLog struct {
	ID         string    `json:"id"`
	StoreID    string    `json:"-"`
	Source     string    `json:"source"`
	Folder     string    `json:"folder"`
	Change     string    `json:"change"`
	Detail     string    `json:"detail"`
	Status     string    `json:"status"`
	DurationMS int64     `json:"duration_ms"`
	SizeBytes  int64     `json:"size_bytes"`
	CreatedAt  time.Time `json:"created_at"`
}
