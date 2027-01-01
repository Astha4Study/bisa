package router_test

import (
	"context"
	"encoding/json"
	"net/http"
	"testing"
	"time"

	"bisa/internal/model"
	"bisa/internal/repository"
	"bisa/internal/router"
)

func TestOverviewEndpointIsAuthenticatedStoreScopedAndReal(t *testing.T) {
	ctx := context.Background()
	users := repository.NewInMemoryUserRepository()
	stores := repository.NewInMemoryStoreRepository()
	roles := repository.NewInMemoryRoleRepository()
	gateway := repository.NewInMemoryGatewayRepository()
	desktop := repository.NewInMemoryDesktopSyncRepository()
	testVerifications = repository.NewInMemoryEmailVerificationRepository()
	testSetupApp = nil

	app := router.New(testConfig(), router.Dependencies{
		Users:          users,
		Stores:         stores,
		Roles:          roles,
		Invites:        repository.NewInMemoryInviteRepositoryWithUsers(users, roles),
		Sessions:       repository.NewInMemorySessionRepository(),
		MagicLinks:     repository.NewInMemoryMagicLinkRepository(),
		Verifications:  testVerifications,
		DesktopSync:    desktop,
		Gateway:        gateway,
		SessionTTL:     time.Hour,
		DefaultStoreID: "00000000-0000-4000-8000-000000000001",
	})
	owner := registerOwner(t, app, "overview@example.com")

	if _, err := gateway.SavePricing(ctx, []model.AIPricing{
		{Model: "model-a", Provider: "Provider A", PriceIn: 1000, PriceOut: 2000},
	}); err != nil {
		t.Fatalf("save pricing: %v", err)
	}
	now := time.Now().UTC()
	if err := gateway.AddLog(ctx, model.AIGatewayLog{
		StoreID: owner.Store.ID, StoreName: owner.Store.Name, Model: "model-a",
		UsageIn: 1_000_000, UsageOut: 0, StatusCode: 200, CreatedAt: now,
	}); err != nil {
		t.Fatalf("add owner log: %v", err)
	}
	// Store lain tidak boleh bocor ke owner.
	if err := gateway.AddLog(ctx, model.AIGatewayLog{
		StoreID: "store-lain", StoreName: "Toko Lain", Model: "model-a",
		UsageIn: 9_000_000, StatusCode: 200, CreatedAt: now,
	}); err != nil {
		t.Fatalf("add other log: %v", err)
	}
	if _, err := desktop.SaveSources(ctx, owner.Store.ID, []model.DesktopSource{
		{Folder: `C:\POS`, FileName: "kasir.db", FilePath: `C:\POS\kasir.db`, Rows: 42, Enabled: true},
	}); err != nil {
		t.Fatalf("save source: %v", err)
	}

	resp, _ := doAuthRequest(t, app, http.MethodGet, "/api/v1/overview?range=7d", "", "")
	if resp.StatusCode != http.StatusUnauthorized {
		t.Fatalf("no auth: want 401, got %d", resp.StatusCode)
	}

	resp, body := doAuthRequest(t, app, http.MethodGet, "/api/v1/overview?range=7d", "", owner.Token)
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("overview: want 200, got %d (%+v)", resp.StatusCode, body.Error)
	}
	var data model.Overview
	if err := json.Unmarshal(body.Data, &data); err != nil {
		t.Fatalf("decode overview: %v", err)
	}
	if data.Summary.Requests != 1 || data.Summary.TokensIn != 1_000_000 || data.Summary.CostIDR != 1000 {
		t.Fatalf("overview summary wrong: %+v", data.Summary)
	}
	if data.Desktop.SourcesActive != 1 || data.Desktop.RowsTotal != 42 {
		t.Fatalf("overview desktop wrong: %+v", data.Desktop)
	}
	if len(data.Daily) != 7 || data.Range != "7d" || data.Timezone != "Asia/Jakarta" {
		t.Fatalf("overview meta wrong: range=%s tz=%s daily=%d", data.Range, data.Timezone, len(data.Daily))
	}

	resp, body = doAuthRequest(t, app, http.MethodGet, "/api/v1/overview?range=90d", "", owner.Token)
	if resp.StatusCode != http.StatusBadRequest || body.Error == nil || body.Error.Code != "INVALID_RANGE" {
		t.Fatalf("invalid range: want 400 INVALID_RANGE, got %d (%+v)", resp.StatusCode, body.Error)
	}
}
