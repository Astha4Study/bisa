package router_test

import (
	"context"
	"encoding/json"
	"net/http"
	"testing"
	"time"

	"github.com/gofiber/fiber/v2"
	"golang.org/x/crypto/bcrypt"

	"bisa/internal/model"
	"bisa/internal/repository"
	"bisa/internal/router"
)

func superadminApp(t *testing.T) (*fiber.App, string, sessionPayload) {
	t.Helper()
	ctx := context.Background()
	users := repository.NewInMemoryUserRepository()
	stores := repository.NewInMemoryStoreRepository()
	roles := repository.NewInMemoryRoleRepository()
	store, err := stores.Create(ctx, model.Store{Name: "BISA Local Development", Slug: "bisa-local-development"})
	if err != nil {
		t.Fatalf("create store: %v", err)
	}
	if err := roles.EnsureSystemRoles(ctx, store.ID); err != nil {
		t.Fatalf("ensure roles: %v", err)
	}
	hash, _ := bcrypt.GenerateFromPassword([]byte("bisa-test-password"), bcrypt.MinCost)
	user, err := users.Create(ctx, store.ID, model.User{
		StoreID: store.ID, Email: "superadmin@example.com", PasswordHash: string(hash),
		Name: "Superadmin", Role: "superadmin", IsActive: true,
	})
	if err != nil {
		t.Fatalf("create superadmin: %v", err)
	}
	role, ok, err := roles.FindByName(ctx, store.ID, "superadmin")
	if err != nil || !ok {
		t.Fatalf("find superadmin role: ok=%v err=%v", ok, err)
	}
	if err := roles.Assign(ctx, store.ID, user.ID, role.ID, user.ID); err != nil {
		t.Fatalf("assign superadmin: %v", err)
	}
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
		DesktopSync:    repository.NewInMemoryDesktopSyncRepository(),
		Gateway:        repository.NewInMemoryGatewayRepository(),
		SessionTTL:     time.Hour,
		DefaultStoreID: store.ID,
	})
	resp, body := doRequest(t, app, http.MethodPost, "/api/v1/auth/login",
		`{"email":"superadmin@example.com","password":"bisa-test-password"}`)
	if resp.StatusCode != fiber.StatusOK {
		t.Fatalf("login superadmin: want 200, got %d (%+v)", resp.StatusCode, body.Error)
	}
	var session sessionPayload
	if err := json.Unmarshal(body.Data, &session); err != nil {
		t.Fatalf("decode login: %v", err)
	}
	owner := registerOwner(t, app, "owner@example.com")
	return app, session.Token, owner
}

func TestSuperadminGatewayRoutesAndRoleGuard(t *testing.T) {
	app, token, owner := superadminApp(t)

	resp, _ := doAuthRequest(t, app, http.MethodGet, "/api/v1/superadmin/providers", "", owner.Token)
	if resp.StatusCode != http.StatusForbidden {
		t.Fatalf("owner guard: want 403, got %d", resp.StatusCode)
	}
	resp, _ = doAuthRequest(t, app, http.MethodGet, "/api/v1/superadmin/telemetry", "", "")
	if resp.StatusCode != http.StatusUnauthorized {
		t.Fatalf("no auth: want 401, got %d", resp.StatusCode)
	}

	resp, body := doAuthRequest(t, app, http.MethodPost, "/api/v1/superadmin/providers", `{
		"name":"OpenAI Production","base_url":"https://api.openai.com/v1","api_key":"sk-test",
		"models":["gpt-4o-mini"],"status":"Aktif"}`, token)
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("create provider: %d %+v", resp.StatusCode, body.Error)
	}
	var created struct {
		ID string `json:"id"`
	}
	_ = json.Unmarshal(body.Data, &created)
	if created.ID == "" {
		t.Fatal("provider id empty")
	}

	resp, _ = doAuthRequest(t, app, http.MethodGet, "/api/v1/superadmin/providers", "", token)
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("list providers: %d", resp.StatusCode)
	}
	resp, _ = doAuthRequest(t, app, http.MethodPut, "/api/v1/superadmin/pricing",
		`{"rows":[{"model":"gpt-4o-mini","provider":"OpenAI","price_in":2400,"price_out":9600,"margin":25}]}`, token)
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("save pricing: %d", resp.StatusCode)
	}
	resp, _ = doAuthRequest(t, app, http.MethodGet, "/api/v1/superadmin/telemetry", "", token)
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("telemetry: %d", resp.StatusCode)
	}
	resp, _ = doAuthRequest(t, app, http.MethodGet, "/api/v1/superadmin/logs?status=all", "", token)
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("logs: %d", resp.StatusCode)
	}
	resp, _ = doAuthRequest(t, app, http.MethodDelete, "/api/v1/superadmin/providers/"+created.ID, "", token)
	if resp.StatusCode != http.StatusNoContent {
		t.Fatalf("delete provider: %d", resp.StatusCode)
	}
}
