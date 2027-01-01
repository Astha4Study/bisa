package repository

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"sync"
	"time"

	"github.com/google/uuid"

	"bisa/internal/model"
)

var ErrGatewayNotFound = errors.New("gateway resource not found")

type GatewayRepository interface {
	ListProviders(ctx context.Context) ([]model.AIProvider, error)
	FindProvider(ctx context.Context, id string) (model.AIProvider, bool, error)
	SaveProvider(ctx context.Context, p model.AIProvider) (model.AIProvider, error)
	DeleteProvider(ctx context.Context, id string) error
	ListPricing(ctx context.Context) ([]model.AIPricing, error)
	SavePricing(ctx context.Context, rows []model.AIPricing) ([]model.AIPricing, error)
	ListLogs(ctx context.Context, since time.Time, limit int) ([]model.AIGatewayLog, error)
	ListStoreLogs(ctx context.Context, storeID string, since, until time.Time) ([]model.AIGatewayLog, error)
	AddLog(ctx context.Context, entry model.AIGatewayLog) error
}

type InMemoryGatewayRepository struct {
	mu        sync.RWMutex
	providers []model.AIProvider
	pricing   []model.AIPricing
	logs      []model.AIGatewayLog
}

func NewInMemoryGatewayRepository() *InMemoryGatewayRepository {
	return &InMemoryGatewayRepository{}
}

func (r *InMemoryGatewayRepository) ListProviders(_ context.Context) ([]model.AIProvider, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	return append([]model.AIProvider(nil), r.providers...), nil
}

func (r *InMemoryGatewayRepository) FindProvider(_ context.Context, id string) (model.AIProvider, bool, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	for _, p := range r.providers {
		if p.ID == id {
			return p, true, nil
		}
	}
	return model.AIProvider{}, false, nil
}

func (r *InMemoryGatewayRepository) SaveProvider(_ context.Context, p model.AIProvider) (model.AIProvider, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	now := time.Now().UTC()
	if p.ID == "" {
		p.ID = uuid.NewString()
		p.CreatedAt = now
		for _, existing := range r.providers {
			if existing.ID == p.ID {
				break
			}
		}
		r.providers = append([]model.AIProvider{p}, r.providers...)
		return p, nil
	}
	for i, existing := range r.providers {
		if existing.ID == p.ID {
			p.CreatedAt = existing.CreatedAt
			p.UpdatedAt = now
			r.providers[i] = p
			return p, nil
		}
	}
	p.CreatedAt = now
	p.UpdatedAt = now
	r.providers = append([]model.AIProvider{p}, r.providers...)
	return p, nil
}

func (r *InMemoryGatewayRepository) DeleteProvider(_ context.Context, id string) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	for i, p := range r.providers {
		if p.ID == id {
			r.providers = append(r.providers[:i], r.providers[i+1:]...)
			return nil
		}
	}
	return ErrGatewayNotFound
}

func (r *InMemoryGatewayRepository) ListPricing(_ context.Context) ([]model.AIPricing, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	return append([]model.AIPricing(nil), r.pricing...), nil
}

func (r *InMemoryGatewayRepository) SavePricing(_ context.Context, rows []model.AIPricing) ([]model.AIPricing, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	now := time.Now().UTC()
	out := append([]model.AIPricing(nil), r.pricing...)
	for _, row := range rows {
		row.UpdatedAt = now
		replaced := false
		for i := range out {
			if out[i].Model == row.Model {
				out[i] = row
				replaced = true
				break
			}
		}
		if !replaced {
			out = append(out, row)
		}
	}
	r.pricing = out
	return append([]model.AIPricing(nil), out...), nil
}

func (r *InMemoryGatewayRepository) ListLogs(_ context.Context, since time.Time, limit int) ([]model.AIGatewayLog, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	out := make([]model.AIGatewayLog, 0, len(r.logs))
	for i := len(r.logs) - 1; i >= 0; i-- {
		if !r.logs[i].CreatedAt.Before(since) {
			out = append(out, r.logs[i])
		}
	}
	if limit > 0 && len(out) > limit {
		out = out[:limit]
	}
	return out, nil
}

func (r *InMemoryGatewayRepository) ListStoreLogs(_ context.Context, storeID string, since, until time.Time) ([]model.AIGatewayLog, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	out := make([]model.AIGatewayLog, 0)
	for i := len(r.logs) - 1; i >= 0; i-- {
		entry := r.logs[i]
		if entry.StoreID != storeID || entry.CreatedAt.Before(since) || !entry.CreatedAt.Before(until) {
			continue
		}
		out = append(out, entry)
	}
	return out, nil
}

func (r *InMemoryGatewayRepository) AddLog(_ context.Context, entry model.AIGatewayLog) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	if entry.ID == "" {
		entry.ID = uuid.NewString()
	}
	if entry.CreatedAt.IsZero() {
		entry.CreatedAt = time.Now().UTC()
	}
	r.logs = append(r.logs, entry)
	if len(r.logs) > 1000 {
		r.logs = r.logs[len(r.logs)-1000:]
	}
	return nil
}

type PostgresGatewayRepository struct {
	db *sql.DB
}

func NewPostgresGatewayRepository(db *sql.DB) *PostgresGatewayRepository {
	return &PostgresGatewayRepository{db: db}
}

func jsonMarshal(v any) ([]byte, error) { return json.Marshal(v) }

func jsonUnmarshal(raw []byte, v any) error {
	if len(raw) == 0 {
		return nil
	}
	return json.Unmarshal(raw, v)
}

func (r *PostgresGatewayRepository) ListProviders(ctx context.Context) ([]model.AIProvider, error) {
	rows, err := r.db.QueryContext(ctx, `
		SELECT id::text, name, base_url, api_key, models, status, ping_ms, updated_at, created_at
		FROM ai_providers ORDER BY created_at ASC`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := make([]model.AIProvider, 0)
	for rows.Next() {
		var p model.AIProvider
		var models []byte
		if err := rows.Scan(&p.ID, &p.Name, &p.BaseURL, &p.APIKey, &models, &p.Status, &p.PingMS, &p.UpdatedAt, &p.CreatedAt); err != nil {
			return nil, err
		}
		_ = jsonUnmarshal(models, &p.Models)
		out = append(out, p)
	}
	return out, rows.Err()
}

func (r *PostgresGatewayRepository) FindProvider(ctx context.Context, id string) (model.AIProvider, bool, error) {
	var p model.AIProvider
	var models []byte
	err := r.db.QueryRowContext(ctx, `
		SELECT id::text, name, base_url, api_key, models, status, ping_ms, updated_at, created_at
		FROM ai_providers WHERE id::text = $1`, id).
		Scan(&p.ID, &p.Name, &p.BaseURL, &p.APIKey, &models, &p.Status, &p.PingMS, &p.UpdatedAt, &p.CreatedAt)
	if errors.Is(err, sql.ErrNoRows) {
		return model.AIProvider{}, false, nil
	}
	if err != nil {
		return model.AIProvider{}, false, err
	}
	_ = jsonUnmarshal(models, &p.Models)
	return p, true, nil
}

func (r *PostgresGatewayRepository) SaveProvider(ctx context.Context, p model.AIProvider) (model.AIProvider, error) {
	modelsJSON, _ := jsonMarshal(p.Models)
	if p.ID == "" {
		err := r.db.QueryRowContext(ctx, `
			INSERT INTO ai_providers (name, base_url, api_key, models, status, ping_ms)
			VALUES ($1, $2, $3, $4, $5, $6)
			RETURNING id::text, updated_at, created_at`,
			p.Name, p.BaseURL, p.APIKey, modelsJSON, p.Status, p.PingMS).
			Scan(&p.ID, &p.UpdatedAt, &p.CreatedAt)
		return p, err
	}
	var created time.Time
	err := r.db.QueryRowContext(ctx, `
		UPDATE ai_providers SET name=$2, base_url=$3, api_key=$4, models=$5, status=$6, ping_ms=$7, updated_at=now()
		WHERE id::text=$1
		RETURNING id::text, updated_at, created_at`,
		p.ID, p.Name, p.BaseURL, p.APIKey, modelsJSON, p.Status, p.PingMS).
		Scan(&p.ID, &p.UpdatedAt, &created)
	if errors.Is(err, sql.ErrNoRows) {
		return model.AIProvider{}, ErrGatewayNotFound
	}
	p.CreatedAt = created
	return p, err
}

func (r *PostgresGatewayRepository) DeleteProvider(ctx context.Context, id string) error {
	res, err := r.db.ExecContext(ctx, `DELETE FROM ai_providers WHERE id::text = $1`, id)
	if err != nil {
		return err
	}
	n, _ := res.RowsAffected()
	if n == 0 {
		return ErrGatewayNotFound
	}
	return nil
}

func (r *PostgresGatewayRepository) ListPricing(ctx context.Context) ([]model.AIPricing, error) {
	rows, err := r.db.QueryContext(ctx, `SELECT model, provider_label, price_in, price_out, margin, updated_at FROM ai_pricing ORDER BY created_at ASC`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := make([]model.AIPricing, 0)
	for rows.Next() {
		var row model.AIPricing
		if err := rows.Scan(&row.Model, &row.Provider, &row.PriceIn, &row.PriceOut, &row.Margin, &row.UpdatedAt); err != nil {
			return nil, err
		}
		out = append(out, row)
	}
	return out, rows.Err()
}

func (r *PostgresGatewayRepository) SavePricing(ctx context.Context, rows []model.AIPricing) ([]model.AIPricing, error) {
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback()
	for _, row := range rows {
		if _, err := tx.ExecContext(ctx, `
			INSERT INTO ai_pricing (model, provider_label, price_in, price_out, margin, updated_at)
			VALUES ($1, $2, $3, $4, $5, now())
			ON CONFLICT (model) DO UPDATE SET provider_label=EXCLUDED.provider_label,
				price_in=EXCLUDED.price_in, price_out=EXCLUDED.price_out,
				margin=EXCLUDED.margin, updated_at=now()`,
			row.Model, row.Provider, row.PriceIn, row.PriceOut, row.Margin); err != nil {
			return nil, err
		}
	}
	if err := tx.Commit(); err != nil {
		return nil, err
	}
	return r.ListPricing(ctx)
}

func (r *PostgresGatewayRepository) ListLogs(ctx context.Context, since time.Time, limit int) ([]model.AIGatewayLog, error) {
	if limit <= 0 || limit > 500 {
		limit = 200
	}
	rows, err := r.db.QueryContext(ctx, `
		SELECT id::text, COALESCE(store_id::text, ''), store_name, model, endpoint,
			usage_in, usage_out, latency_ms, status_code, detail, created_at
		FROM ai_gateway_logs WHERE created_at >= $1 ORDER BY created_at DESC LIMIT $2`, since, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := make([]model.AIGatewayLog, 0)
	for rows.Next() {
		var l model.AIGatewayLog
		if err := rows.Scan(&l.ID, &l.StoreID, &l.StoreName, &l.Model, &l.Endpoint,
			&l.UsageIn, &l.UsageOut, &l.LatencyMS, &l.StatusCode, &l.Detail, &l.CreatedAt); err != nil {
			return nil, err
		}
		out = append(out, l)
	}
	return out, rows.Err()
}

func (r *PostgresGatewayRepository) ListStoreLogs(ctx context.Context, storeID string, since, until time.Time) ([]model.AIGatewayLog, error) {
	rows, err := r.db.QueryContext(ctx, `
		SELECT id::text, COALESCE(store_id::text, ''), store_name, model, endpoint,
			usage_in, usage_out, latency_ms, status_code, detail, created_at
		FROM ai_gateway_logs
		WHERE store_id = $1 AND created_at >= $2 AND created_at < $3
		ORDER BY created_at DESC`, storeID, since, until)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := make([]model.AIGatewayLog, 0)
	for rows.Next() {
		var l model.AIGatewayLog
		if err := rows.Scan(&l.ID, &l.StoreID, &l.StoreName, &l.Model, &l.Endpoint,
			&l.UsageIn, &l.UsageOut, &l.LatencyMS, &l.StatusCode, &l.Detail, &l.CreatedAt); err != nil {
			return nil, err
		}
		out = append(out, l)
	}
	return out, rows.Err()
}

func (r *PostgresGatewayRepository) AddLog(ctx context.Context, l model.AIGatewayLog) error {
	if l.CreatedAt.IsZero() {
		l.CreatedAt = time.Now().UTC()
	}
	var storeID any
	if l.StoreID != "" {
		storeID = l.StoreID
	}
	_, err := r.db.ExecContext(ctx, `
		INSERT INTO ai_gateway_logs (store_id, store_name, model, endpoint, usage_in, usage_out, latency_ms, status_code, detail, created_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
		storeID, l.StoreName, l.Model, l.Endpoint, l.UsageIn, l.UsageOut, l.LatencyMS, l.StatusCode, l.Detail, l.CreatedAt)
	return err
}

var _ GatewayRepository = (*InMemoryGatewayRepository)(nil)
var _ GatewayRepository = (*PostgresGatewayRepository)(nil)
