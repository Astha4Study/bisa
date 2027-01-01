package model

import "time"

// AIProvider is an OpenAI-compatible LLM endpoint managed by superadmin.
type AIProvider struct {
	ID        string    `json:"id"`
	Name      string    `json:"name"`
	BaseURL   string    `json:"base_url"`
	APIKey    string    `json:"api_key"`
	Models    []string  `json:"models"`
	Status    string    `json:"status"`
	PingMS    int64     `json:"ping_ms"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

// AIPricing is the cost and margin per 1M tokens for one model.
type AIPricing struct {
	Model     string    `json:"model"`
	Provider  string    `json:"provider"`
	PriceIn   int64     `json:"price_in"`
	PriceOut  int64     `json:"price_out"`
	Margin    int64     `json:"margin"`
	UpdatedAt time.Time `json:"updated_at"`
}

// AIGatewayLog records one upstream LLM call for telemetry and billing.
type AIGatewayLog struct {
	ID         string    `json:"id"`
	StoreID    string    `json:"store_id,omitempty"`
	StoreName  string    `json:"store_name"`
	Model      string    `json:"model"`
	Endpoint   string    `json:"endpoint"`
	UsageIn    int64     `json:"usage_in"`
	UsageOut   int64     `json:"usage_out"`
	LatencyMS  int64     `json:"latency_ms"`
	StatusCode int       `json:"status_code"`
	Detail     string    `json:"detail"`
	CreatedAt  time.Time `json:"created_at"`
}

// AITelemetry is the aggregated 24h summary shown on the superadmin dashboard.
type AITelemetry struct {
	TotalTokensIn   int64   `json:"total_tokens_in"`
	TotalTokensOut  int64   `json:"total_tokens_out"`
	AvgLatencyMS    int64   `json:"avg_latency_ms"`
	P95LatencyMS    int64   `json:"p95_latency_ms"`
	P99LatencyMS    int64   `json:"p99_latency_ms"`
	ErrorRate       float64 `json:"error_rate"`
	Count429        int     `json:"count_429"`
	Count502        int     `json:"count_502"`
	Revenue         int64   `json:"revenue"`
	MarginPercent   float64 `json:"margin_percent"`
	TotalRequests   int     `json:"total_requests"`
	ActiveProviders int     `json:"active_providers"`
	TotalModels     int     `json:"total_models"`
}
