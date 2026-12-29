package repository

import (
	"context"
	"database/sql"
	"errors"
	"sync"
	"time"

	"github.com/google/uuid"

	"bisa/internal/model"
)

var ErrDesktopSourceNotFound = errors.New("desktop source not found")

// DesktopSyncRepository stores the local sources and sync logs reported by
// desktop clients, always scoped to one store.
type DesktopSyncRepository interface {
	ListSources(ctx context.Context, storeID string) ([]model.DesktopSource, error)
	SaveSources(ctx context.Context, storeID string, sources []model.DesktopSource) ([]model.DesktopSource, error)
	DeleteSource(ctx context.Context, storeID, id string) error
	ListLogs(ctx context.Context, storeID string, limit int) ([]model.DesktopSyncLog, error)
	AddLogs(ctx context.Context, storeID string, logs []model.DesktopSyncLog) error
}

// InMemoryDesktopSyncRepository is the test double for DesktopSyncRepository.
type InMemoryDesktopSyncRepository struct {
	mu      sync.RWMutex
	sources map[string][]model.DesktopSource
	logs    map[string][]model.DesktopSyncLog
}

func NewInMemoryDesktopSyncRepository() *InMemoryDesktopSyncRepository {
	return &InMemoryDesktopSyncRepository{
		sources: make(map[string][]model.DesktopSource),
		logs:    make(map[string][]model.DesktopSyncLog),
	}
}

func (r *InMemoryDesktopSyncRepository) ListSources(_ context.Context, storeID string) ([]model.DesktopSource, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	return append([]model.DesktopSource(nil), r.sources[storeID]...), nil
}

func (r *InMemoryDesktopSyncRepository) SaveSources(_ context.Context, storeID string, sources []model.DesktopSource) ([]model.DesktopSource, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	now := time.Now().UTC()
	for _, source := range sources {
		if source.ID == "" {
			source.ID = uuid.NewString()
		}
		source.StoreID = storeID
		source.UpdatedAt = now
		replaced := false
		for i, existing := range r.sources[storeID] {
			if existing.FilePath == source.FilePath {
				r.sources[storeID][i] = source
				replaced = true
				break
			}
		}
		if !replaced {
			r.sources[storeID] = append(r.sources[storeID], source)
		}
	}
	return append([]model.DesktopSource(nil), r.sources[storeID]...), nil
}

func (r *InMemoryDesktopSyncRepository) DeleteSource(_ context.Context, storeID, id string) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	list := r.sources[storeID]
	for i, source := range list {
		if source.ID == id || source.FilePath == id {
			r.sources[storeID] = append(list[:i], list[i+1:]...)
			return nil
		}
	}
	return ErrDesktopSourceNotFound
}

func (r *InMemoryDesktopSyncRepository) ListLogs(_ context.Context, storeID string, limit int) ([]model.DesktopSyncLog, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	list := r.logs[storeID]
	if limit > 0 && len(list) > limit {
		list = list[len(list)-limit:]
	}
	out := make([]model.DesktopSyncLog, len(list))
	for i := range list {
		out[len(list)-1-i] = list[i]
	}
	return out, nil
}

func (r *InMemoryDesktopSyncRepository) AddLogs(_ context.Context, storeID string, logs []model.DesktopSyncLog) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	now := time.Now().UTC()
	for _, log := range logs {
		if log.ID == "" {
			log.ID = uuid.NewString()
		}
		if log.CreatedAt.IsZero() {
			log.CreatedAt = now
		}
		log.StoreID = storeID
		r.logs[storeID] = append(r.logs[storeID], log)
	}
	if len(r.logs[storeID]) > 500 {
		r.logs[storeID] = r.logs[storeID][len(r.logs[storeID])-500:]
	}
	return nil
}

var _ DesktopSyncRepository = (*InMemoryDesktopSyncRepository)(nil)

// PostgresDesktopSyncRepository stores desktop sources and logs in PostgreSQL.
type PostgresDesktopSyncRepository struct {
	db *sql.DB
}

func NewPostgresDesktopSyncRepository(db *sql.DB) *PostgresDesktopSyncRepository {
	return &PostgresDesktopSyncRepository{db: db}
}

var _ DesktopSyncRepository = (*PostgresDesktopSyncRepository)(nil)

func (r *PostgresDesktopSyncRepository) ListSources(ctx context.Context, storeID string) ([]model.DesktopSource, error) {
	rows, err := r.db.QueryContext(ctx, `
		SELECT id::text, folder, file_name, file_path, kind, schema_name, row_count, enabled, updated_at
		FROM desktop_sources WHERE store_id = $1 ORDER BY updated_at DESC, file_name ASC`, storeID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := make([]model.DesktopSource, 0)
	for rows.Next() {
		var source model.DesktopSource
		if err := rows.Scan(&source.ID, &source.Folder, &source.FileName, &source.FilePath,
			&source.Kind, &source.Schema, &source.Rows, &source.Enabled, &source.UpdatedAt); err != nil {
			return nil, err
		}
		source.StoreID = storeID
		out = append(out, source)
	}
	return out, rows.Err()
}

func (r *PostgresDesktopSyncRepository) SaveSources(ctx context.Context, storeID string, sources []model.DesktopSource) ([]model.DesktopSource, error) {
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback()

	for _, source := range sources {
		if _, err := tx.ExecContext(ctx, `
			INSERT INTO desktop_sources (store_id, folder, file_name, file_path, kind, schema_name, row_count, enabled, updated_at)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8, now())
			ON CONFLICT (store_id, file_path) DO UPDATE SET
				folder = EXCLUDED.folder,
				file_name = EXCLUDED.file_name,
				kind = EXCLUDED.kind,
				schema_name = EXCLUDED.schema_name,
				row_count = EXCLUDED.row_count,
				enabled = EXCLUDED.enabled,
				updated_at = now()`,
			storeID, source.Folder, source.FileName, source.FilePath, source.Kind,
			source.Schema, source.Rows, source.Enabled); err != nil {
			return nil, err
		}
	}
	if err := tx.Commit(); err != nil {
		return nil, err
	}
	return r.ListSources(ctx, storeID)
}

func (r *PostgresDesktopSyncRepository) DeleteSource(ctx context.Context, storeID, id string) error {
	result, err := r.db.ExecContext(ctx,
		`DELETE FROM desktop_sources WHERE store_id = $1 AND (id::text = $2 OR file_path = $2)`,
		storeID, id)
	if err != nil {
		return err
	}
	affected, _ := result.RowsAffected()
	if affected == 0 {
		return ErrDesktopSourceNotFound
	}
	return nil
}

func (r *PostgresDesktopSyncRepository) ListLogs(ctx context.Context, storeID string, limit int) ([]model.DesktopSyncLog, error) {
	if limit <= 0 || limit > 500 {
		limit = 100
	}
	rows, err := r.db.QueryContext(ctx, `
		SELECT id::text, source, folder, change_text, detail, status, duration_ms, size_bytes, created_at
		FROM desktop_sync_logs WHERE store_id = $1 ORDER BY created_at DESC, id DESC LIMIT $2`,
		storeID, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := make([]model.DesktopSyncLog, 0)
	for rows.Next() {
		var log model.DesktopSyncLog
		if err := rows.Scan(&log.ID, &log.Source, &log.Folder, &log.Change, &log.Detail,
			&log.Status, &log.DurationMS, &log.SizeBytes, &log.CreatedAt); err != nil {
			return nil, err
		}
		log.StoreID = storeID
		out = append(out, log)
	}
	return out, rows.Err()
}

func (r *PostgresDesktopSyncRepository) AddLogs(ctx context.Context, storeID string, logs []model.DesktopSyncLog) error {
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	for _, log := range logs {
		createdAt := log.CreatedAt
		if createdAt.IsZero() {
			createdAt = time.Now().UTC()
		}
		if _, err := tx.ExecContext(ctx, `
			INSERT INTO desktop_sync_logs (store_id, source, folder, change_text, detail, status, duration_ms, size_bytes, created_at)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
			storeID, log.Source, log.Folder, log.Change, log.Detail, log.Status,
			log.DurationMS, log.SizeBytes, createdAt); err != nil {
			return err
		}
	}
	return tx.Commit()
}
