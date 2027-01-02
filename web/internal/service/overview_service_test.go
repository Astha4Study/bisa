package service

import (
	"context"
	"errors"
	"testing"
	"time"

	"bisa/internal/model"
	"bisa/internal/repository"
)

func TestOverviewAggregatesStoreUsageInWIB(t *testing.T) {
	ctx := context.Background()
	gateway := repository.NewInMemoryGatewayRepository()
	desktop := repository.NewInMemoryDesktopSyncRepository()

	if _, err := NewGatewayService(gateway).SavePricing(ctx, []PricingInput{
		{Model: "model-a", Provider: "Provider A", PriceIn: 1000, PriceOut: 2000},
	}); err != nil {
		t.Fatalf("save pricing: %v", err)
	}

	logs := []model.AIGatewayLog{
		// Hari ini (WIB): 1M token input = Rp 1.000.
		{StoreID: "store-1", StoreName: "Toko A", Model: "model-a", UsageIn: 1_000_000, UsageOut: 0, StatusCode: 200, CreatedAt: time.Date(2027, 1, 1, 3, 0, 0, 0, time.UTC)},
		// Hari ini (WIB): 0,5M input + 0,1M output = Rp 500 + Rp 200 = Rp 700.
		{StoreID: "store-1", StoreName: "Toko A", Model: "model-a", UsageIn: 500_000, UsageOut: 100_000, StatusCode: 200, CreatedAt: time.Date(2027, 1, 1, 4, 0, 0, 0, time.UTC)},
		// Gagal: dihitung sebagai request/error, bukan biaya.
		{StoreID: "store-1", StoreName: "Toko A", Model: "model-a", StatusCode: 429, CreatedAt: time.Date(2026, 12, 31, 4, 0, 0, 0, time.UTC)},
		// Periode sebelumnya (7 hari sebelum 26 Des - 1 Jan): Rp 1.000.
		{StoreID: "store-1", StoreName: "Toko A", Model: "model-a", UsageIn: 1_000_000, StatusCode: 200, CreatedAt: time.Date(2026, 12, 24, 3, 0, 0, 0, time.UTC)},
		// Store lain tidak boleh ikut terhitung.
		{StoreID: "store-2", StoreName: "Toko B", Model: "model-a", UsageIn: 9_000_000, StatusCode: 200, CreatedAt: time.Date(2027, 1, 1, 3, 0, 0, 0, time.UTC)},
	}
	for _, entry := range logs {
		if err := gateway.AddLog(ctx, entry); err != nil {
			t.Fatalf("add log: %v", err)
		}
	}

	if _, err := desktop.SaveSources(ctx, "store-1", []model.DesktopSource{
		{Folder: `C:\POS`, FileName: "kasir.db", FilePath: `C:\POS\kasir.db`, Rows: 120, Enabled: true},
		{Folder: `C:\POS`, FileName: "lama.xlsx", FilePath: `C:\POS\lama.xlsx`, Rows: 30, Enabled: false},
	}); err != nil {
		t.Fatalf("save sources: %v", err)
	}
	if err := desktop.AddLogs(ctx, "store-1", []model.DesktopSyncLog{
		{Source: "kasir.db", Folder: `C:\POS`, Change: "Sinkronisasi manual", Detail: "120 baris", Status: "Berhasil", CreatedAt: time.Date(2027, 1, 1, 5, 0, 0, 0, time.UTC)},
	}); err != nil {
		t.Fatalf("add logs: %v", err)
	}

	svc := NewOverviewService(gateway, desktop)
	svc.now = func() time.Time { return time.Date(2027, 1, 1, 6, 0, 0, 0, time.UTC) }

	got, err := svc.Build(ctx, "store-1", "7d")
	if err != nil {
		t.Fatalf("build overview: %v", err)
	}

	if got.Range != "7d" || got.Timezone != "Asia/Jakarta" {
		t.Fatalf("unexpected meta: %+v", got)
	}
	if len(got.Daily) != 7 {
		t.Fatalf("daily: want 7, got %d", len(got.Daily))
	}
	if got.Daily[0].Date != "2026-12-26" || got.Daily[6].Date != "2027-01-01" {
		t.Fatalf("daily range wrong: first=%s last=%s", got.Daily[0].Date, got.Daily[6].Date)
	}
	if got.Summary.Requests != 3 || got.Summary.Errors != 1 {
		t.Fatalf("summary requests/errors wrong: %+v", got.Summary)
	}
	if got.Summary.TokensIn != 1_500_000 || got.Summary.TokensOut != 100_000 || got.Summary.TokensTotal != 1_600_000 {
		t.Fatalf("summary tokens wrong: %+v", got.Summary)
	}
	if got.Summary.CostIDR != 1700 {
		t.Fatalf("summary cost: want 1700, got %v", got.Summary.CostIDR)
	}
	if got.Summary.Previous.Requests != 1 || got.Summary.Previous.CostIDR != 1000 {
		t.Fatalf("previous summary wrong: %+v", got.Summary.Previous)
	}
	if got.Daily[6].Requests != 2 || got.Daily[6].CostIDR != 1700 {
		t.Fatalf("today bucket wrong: %+v", got.Daily[6])
	}
	if len(got.Breakdown) != 1 || got.Breakdown[0].Model != "model-a" || got.Breakdown[0].Requests != 3 {
		t.Fatalf("breakdown wrong: %+v", got.Breakdown)
	}
	if got.Desktop.SourcesTotal != 2 || got.Desktop.SourcesActive != 1 || got.Desktop.RowsTotal != 150 {
		t.Fatalf("desktop summary wrong: %+v", got.Desktop)
	}
	if got.Desktop.LastSyncAt == nil || !got.Desktop.LastSyncAt.Equal(time.Date(2027, 1, 1, 5, 0, 0, 0, time.UTC)) {
		t.Fatalf("last sync wrong: %v", got.Desktop.LastSyncAt)
	}
	if len(got.RecentActivity) != 1 || got.RecentActivity[0].Title != "Sinkronisasi manual" {
		t.Fatalf("recent activity wrong: %+v", got.RecentActivity)
	}
}

func TestOverviewFlagsUnpricedModelsInsteadOfConfirmedZeroCost(t *testing.T) {
	ctx := context.Background()
	gateway := repository.NewInMemoryGatewayRepository()
	desktop := repository.NewInMemoryDesktopSyncRepository()
	if _, err := NewGatewayService(gateway).SavePricing(ctx, []PricingInput{
		{Model: "model-berharga", Provider: "Provider A", PriceIn: 1000, PriceOut: 2000},
	}); err != nil {
		t.Fatalf("save pricing: %v", err)
	}
	logs := []model.AIGatewayLog{
		{StoreID: "store-1", Model: "model-berharga", UsageIn: 1_000_000, StatusCode: 200, CreatedAt: time.Date(2027, 1, 1, 3, 0, 0, 0, time.UTC)},
		{StoreID: "store-1", Model: "model-tanpa-harga", UsageIn: 500_000, StatusCode: 200, CreatedAt: time.Date(2027, 1, 1, 4, 0, 0, 0, time.UTC)},
		// Request gagal tidak dihitung sebagai unpriced.
		{StoreID: "store-1", Model: "model-tanpa-harga", StatusCode: 500, CreatedAt: time.Date(2027, 1, 1, 5, 0, 0, 0, time.UTC)},
	}
	for _, entry := range logs {
		if err := gateway.AddLog(ctx, entry); err != nil {
			t.Fatalf("add log: %v", err)
		}
	}
	svc := NewOverviewService(gateway, desktop)
	svc.now = func() time.Time { return time.Date(2027, 1, 1, 6, 0, 0, 0, time.UTC) }

	got, err := svc.Build(ctx, "store-1", "7d")
	if err != nil {
		t.Fatalf("build overview: %v", err)
	}
	if got.Summary.CostIDR != 1000 || got.Summary.UnpricedRequests != 1 {
		t.Fatalf("summary cost/unpriced wrong: %+v", got.Summary)
	}
	var unpriced *model.OverviewBreakdown
	for i := range got.Breakdown {
		if got.Breakdown[i].Model == "model-tanpa-harga" {
			unpriced = &got.Breakdown[i]
		}
	}
	if unpriced == nil || unpriced.UnpricedRequests != 1 || unpriced.CostIDR != 0 {
		t.Fatalf("unpriced breakdown wrong: %+v", unpriced)
	}
}

func TestOverviewSupports30DaysAndRejectsUnknownRange(t *testing.T) {
	svc := NewOverviewService(
		repository.NewInMemoryGatewayRepository(),
		repository.NewInMemoryDesktopSyncRepository(),
	)
	svc.now = func() time.Time { return time.Date(2027, 1, 1, 6, 0, 0, 0, time.UTC) }

	got, err := svc.Build(context.Background(), "store-1", "30d")
	if err != nil {
		t.Fatalf("build 30d: %v", err)
	}
	if len(got.Daily) != 30 || got.Daily[0].Date != "2026-12-03" || got.Daily[29].Date != "2027-01-01" {
		t.Fatalf("30d daily range wrong: first=%s len=%d", got.Daily[0].Date, len(got.Daily))
	}
	if _, err := svc.Build(context.Background(), "store-1", "90d"); !errors.Is(err, ErrOverviewInvalidRange) {
		t.Fatalf("want ErrOverviewInvalidRange, got %v", err)
	}
}

func TestOverviewMonthlyBucketsCalendarYear(t *testing.T) {
	ctx := context.Background()
	gateway := repository.NewInMemoryGatewayRepository()
	desktop := repository.NewInMemoryDesktopSyncRepository()
	logs := []model.AIGatewayLog{
		{StoreID: "store-1", Model: "model-a", UsageIn: 100_000, StatusCode: 200, CreatedAt: time.Date(2027, 1, 10, 3, 0, 0, 0, time.UTC)},
		{StoreID: "store-1", Model: "model-a", UsageIn: 200_000, StatusCode: 200, CreatedAt: time.Date(2027, 6, 5, 3, 0, 0, 0, time.UTC)},
		// Tahun sebelumnya untuk pembanding periode.
		{StoreID: "store-1", Model: "model-a", UsageIn: 50_000, StatusCode: 200, CreatedAt: time.Date(2026, 3, 1, 3, 0, 0, 0, time.UTC)},
	}
	for _, entry := range logs {
		if err := gateway.AddLog(ctx, entry); err != nil {
			t.Fatalf("add log: %v", err)
		}
	}
	svc := NewOverviewService(gateway, desktop)
	svc.now = func() time.Time { return time.Date(2027, 6, 15, 6, 0, 0, 0, time.UTC) }

	got, err := svc.Build(ctx, "store-1", "month")
	if err != nil {
		t.Fatalf("build month: %v", err)
	}
	if got.Range != "month" {
		t.Fatalf("range: want month, got %s", got.Range)
	}
	if len(got.Daily) != 12 || got.Daily[0].Date != "2027-01-01" || got.Daily[11].Date != "2027-12-01" {
		t.Fatalf("month buckets wrong: len=%d first=%s last=%s", len(got.Daily), got.Daily[0].Date, got.Daily[11].Date)
	}
	if got.Daily[0].Requests != 1 || got.Daily[5].Requests != 1 || got.Daily[11].Requests != 0 {
		t.Fatalf("month aggregation wrong: jan=%+v jun=%+v dec=%+v", got.Daily[0], got.Daily[5], got.Daily[11])
	}
	if got.Summary.Requests != 2 || got.Summary.TokensIn != 300_000 || got.Summary.Previous.Requests != 1 {
		t.Fatalf("monthly summary wrong: %+v", got.Summary)
	}
}

func TestOverviewPersistsSanityForEmptyStore(t *testing.T) {
	svc := NewOverviewService(
		repository.NewInMemoryGatewayRepository(),
		repository.NewInMemoryDesktopSyncRepository(),
	)
	svc.now = func() time.Time { return time.Date(2027, 1, 1, 6, 0, 0, 0, time.UTC) }

	got, err := svc.Build(context.Background(), "store-kosong", "7d")
	if err != nil {
		t.Fatalf("build empty: %v", err)
	}
	if got.Summary.Requests != 0 || got.Summary.CostIDR != 0 || len(got.Daily) != 7 {
		t.Fatalf("empty overview wrong: %+v", got)
	}
	if got.Desktop.LastSyncAt != nil || got.Desktop.SourcesTotal != 0 {
		t.Fatalf("empty desktop wrong: %+v", got.Desktop)
	}
	if got.RecentActivity == nil || len(got.RecentActivity) != 0 {
		t.Fatalf("recent activity should be empty array, got %#v", got.RecentActivity)
	}
}
