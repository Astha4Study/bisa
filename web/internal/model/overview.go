package model

import "time"

// OverviewTotals is a set of usage totals for one period.
type OverviewTotals struct {
	Requests    int     `json:"requests"`
	TokensIn    int64   `json:"tokens_in"`
	TokensOut   int64   `json:"tokens_out"`
	TokensTotal int64   `json:"tokens_total"`
	CostIDR     float64 `json:"cost_idr"`
}

// OverviewSummary is the current period's totals plus the previous period for
// trend comparison.
type OverviewSummary struct {
	Requests          int            `json:"requests"`
	Errors            int            `json:"errors"`
	UnpricedRequests  int            `json:"unpriced_requests"`
	TokensIn          int64          `json:"tokens_in"`
	TokensOut         int64          `json:"tokens_out"`
	TokensTotal       int64          `json:"tokens_total"`
	CostIDR           float64        `json:"cost_idr"`
	AvgRequestsPerDay float64        `json:"avg_requests_per_day"`
	AvgCostPerDay     float64        `json:"avg_cost_per_day"`
	Previous          OverviewTotals `json:"previous"`
}

// OverviewDaily is one zero-filled day (or month) bucket in the selected range.
type OverviewDaily struct {
	Date        string  `json:"date"`
	Requests    int     `json:"requests"`
	Errors      int     `json:"errors"`
	TokensIn    int64   `json:"tokens_in"`
	TokensOut   int64   `json:"tokens_out"`
	TokensTotal int64   `json:"tokens_total"`
	CostIDR     float64 `json:"cost_idr"`
}

// OverviewBreakdown is token usage grouped by model.
type OverviewBreakdown struct {
	Model            string  `json:"model"`
	Requests         int     `json:"requests"`
	UnpricedRequests int     `json:"unpriced_requests"`
	TokensIn         int64   `json:"tokens_in"`
	TokensOut        int64   `json:"tokens_out"`
	TokensTotal      int64   `json:"tokens_total"`
	CostIDR          float64 `json:"cost_idr"`
}

// OverviewDesktop is the server-side snapshot of desktop sync activity.
type OverviewDesktop struct {
	SourcesTotal  int        `json:"sources_total"`
	SourcesActive int        `json:"sources_active"`
	RowsTotal     int64      `json:"rows_total"`
	LastSyncAt    *time.Time `json:"last_sync_at"`
}

// OverviewActivity is one recent real activity. Currently only desktop sync
// events are reported until the approval/audit backend is wired.
type OverviewActivity struct {
	ID        string    `json:"id"`
	Type      string    `json:"type"`
	Title     string    `json:"title"`
	Detail    string    `json:"detail"`
	Status    string    `json:"status"`
	CreatedAt time.Time `json:"created_at"`
}

// Overview is the tenant-scoped overview & usage payload shared by web and GUI.
type Overview struct {
	Range          string              `json:"range"`
	Timezone       string              `json:"timezone"`
	GeneratedAt    time.Time           `json:"generated_at"`
	Summary        OverviewSummary     `json:"summary"`
	Daily          []OverviewDaily     `json:"daily"`
	Breakdown      []OverviewBreakdown `json:"breakdown"`
	Desktop        OverviewDesktop     `json:"desktop"`
	RecentActivity []OverviewActivity  `json:"recent_activity"`
}
