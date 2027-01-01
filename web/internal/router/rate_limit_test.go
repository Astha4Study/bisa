package router_test

import (
	"context"
	"encoding/json"
	"net/http"
	"strconv"
	"sync"
	"testing"
	"time"

	"github.com/gofiber/fiber/v2"

	"bisa/internal/repository"
	"bisa/internal/router"
)

// newRateLimitedApp builds an app sharing one limiter instance with a small
// quota so tests can exhaust it predictably.
func newRateLimitedApp(t *testing.T, max int) *fiber.App {
	app, _ := newRateLimitedAppWithRoles(t, max)
	return app
}

func newRateLimitedAppWithRoles(t *testing.T, max int) (*fiber.App, *repository.InMemoryRoleRepository) {
	t.Helper()
	cfg := testConfig()
	cfg.RateLimitMax = max
	cfg.RateLimitWindow = time.Minute

	users := repository.NewInMemoryUserRepository()
	roles := repository.NewInMemoryRoleRepository()
	testVerifications = repository.NewInMemoryEmailVerificationRepository()
	deps := router.Dependencies{
		Users:          users,
		Stores:         repository.NewInMemoryStoreRepository(),
		Roles:          roles,
		Invites:        repository.NewInMemoryInviteRepositoryWithUsers(users, roles),
		Sessions:       repository.NewInMemorySessionRepository(),
		MagicLinks:     repository.NewInMemoryMagicLinkRepository(),
		Verifications:  testVerifications,
		DesktopSync:    repository.NewInMemoryDesktopSyncRepository(),
		SessionTTL:     time.Hour,
		DefaultStoreID: "00000000-0000-4000-8000-000000000001",
	}
	app := router.New(cfg, deps)
	// Aplikasi sebarpa tanpa rate limit sempit untuk langkah setup (register + verifikasi).
	setupCfg := testConfig()
	setupCfg.RateLimitMax = 100000
	testSetupApp = router.New(setupCfg, deps)
	return app, roles
}

func TestRateLimitDihitungPerTokenAutentikasi(t *testing.T) {
	app := newRateLimitedApp(t, 3)
	owner := registerOwner(t, app, "budibudi@example.com")
	other := registerOwner(t, app, "pemiliklain@example.com")

	// Owner menghabiskan kuotanya sendiri.
	for i := 0; i < 3; i++ {
		resp, body := doAuthRequest(t, app, http.MethodGet, "/api/v1/auth/me", "", owner.Token)
		if resp.StatusCode != fiber.StatusOK {
			t.Fatalf("owner me #%d: want 200, got %d (%+v)", i, resp.StatusCode, body.Error)
		}
	}
	resp, body := doAuthRequest(t, app, http.MethodGet, "/api/v1/auth/me", "", owner.Token)
	if resp.StatusCode != fiber.StatusTooManyRequests {
		t.Fatalf("owner me ke-4: want 429, got %d (%+v)", resp.StatusCode, body.Error)
	}

	// Akun lain dari IP yang sama tetap dapat kuota penuh.
	resp, body = doAuthRequest(t, app, http.MethodGet, "/api/v1/auth/me", "", other.Token)
	if resp.StatusCode != fiber.StatusOK {
		t.Fatalf("token lain: want 200, got %d (%+v)", resp.StatusCode, body.Error)
	}
	resp, body = doAuthRequest(t, app, http.MethodGet, "/api/v1/members", "", other.Token)
	if resp.StatusCode != fiber.StatusOK {
		t.Fatalf("members token lain: want 200, got %d (%+v)", resp.StatusCode, body.Error)
	}
}

func TestRateLimitBearerTidakValidTetapDihitungPerIP(t *testing.T) {
	app := newRateLimitedApp(t, 3)
	for i := 0; i < 3; i++ {
		resp, _ := doAuthRequest(t, app, http.MethodGet, "/api/v1/auth/me", "", "invalid-token-"+strconv.Itoa(i))
		if resp.StatusCode != fiber.StatusUnauthorized {
			t.Fatalf("token invalid ke-%d: want 401, got %d", i+1, resp.StatusCode)
		}
	}

	resp, _ := doAuthRequest(t, app, http.MethodGet, "/api/v1/auth/me", "", "another-invalid-token")
	if resp.StatusCode != fiber.StatusTooManyRequests {
		t.Fatalf("request berikutnya harus dibatasi per IP, got %d", resp.StatusCode)
	}
}

func TestRateLimitMenahanBurstParalel(t *testing.T) {
	app := newRateLimitedApp(t, 10)
	owner := registerOwner(t, app, "burstowner@example.com")

	const total = 40
	statuses := make(chan int, total)
	var wg sync.WaitGroup
	for i := 0; i < total; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			resp, _ := doAuthRequest(t, app, http.MethodGet, "/api/v1/members", "", owner.Token)
			statuses <- resp.StatusCode
		}()
	}
	wg.Wait()
	close(statuses)

	ok, limited := 0, 0
	for status := range statuses {
		switch status {
		case fiber.StatusOK:
			ok++
		case fiber.StatusTooManyRequests:
			limited++
		}
	}
	if ok > 10 {
		t.Fatalf("kuota bocor: %d request lolos, batas 10", ok)
	}
	if limited == 0 {
		t.Fatalf("burst paralel tidak menghasilkan 429 (ok=%d, limited=%d)", ok, limited)
	}
}

func TestAccessSummaryTanpaInvitePermissionTidakMembocorkanUndangan(t *testing.T) {
	app, roles := newRateLimitedAppWithRoles(t, 10000)
	owner := registerOwner(t, app, "partialpermission@example.com")
	createInvite(t, app, owner.Token, "invitee@example.com")

	role, ok, err := roles.FindUserRole(context.Background(), owner.Store.ID, owner.User.ID)
	if err != nil || !ok {
		t.Fatalf("owner role: found=%v err=%v", ok, err)
	}
	if _, ok, err := roles.ReplacePermissions(context.Background(), owner.Store.ID, role.ID, []string{"user.manage"}); err != nil || !ok {
		t.Fatalf("replace owner permissions: found=%v err=%v", ok, err)
	}

	resp, body := doAuthRequest(t, app, http.MethodGet, "/api/v1/access-summary", "", owner.Token)
	if resp.StatusCode != fiber.StatusOK {
		t.Fatalf("access summary: want 200, got %d (%+v)", resp.StatusCode, body.Error)
	}
	var summary struct {
		CanManage    bool              `json:"can_manage"`
		Invitations  []json.RawMessage `json:"invitations"`
		JoinRequests []json.RawMessage `json:"join_requests"`
	}
	if err := json.Unmarshal(body.Data, &summary); err != nil {
		t.Fatalf("decode access summary: %v", err)
	}
	if !summary.CanManage || len(summary.Invitations) != 0 || len(summary.JoinRequests) != 0 {
		t.Fatalf("summary leaked invite data or lost member permission: %+v", summary)
	}

	resp, body = doAuthRequest(t, app, http.MethodGet, "/api/v1/invitations", "", owner.Token)
	if resp.StatusCode != fiber.StatusForbidden {
		t.Fatalf("invitations without invite.manage: want 403, got %d (%+v)", resp.StatusCode, body.Error)
	}
}

func TestAccessSummaryOwnerSatuRequest(t *testing.T) {
	app := newTestApp(t)
	owner := registerOwner(t, app, "summaryowner@example.com")

	resp, body := doAuthRequest(t, app, http.MethodGet, "/api/v1/access-summary", "", owner.Token)
	if resp.StatusCode != fiber.StatusOK {
		t.Fatalf("access summary: want 200, got %d (%+v)", resp.StatusCode, body.Error)
	}
	var summary struct {
		Members      []map[string]any `json:"members"`
		Invitations  []map[string]any `json:"invitations"`
		JoinRequests []map[string]any `json:"join_requests"`
		CanManage    bool             `json:"can_manage"`
	}
	if err := json.Unmarshal(body.Data, &summary); err != nil {
		t.Fatalf("decode access summary: %v", err)
	}
	if !summary.CanManage {
		t.Fatal("owner must be able to manage members")
	}
	if len(summary.Members) != 1 || len(summary.Invitations) != 0 || len(summary.JoinRequests) != 0 {
		t.Fatalf("unexpected summary payload: %+v", summary)
	}
}
