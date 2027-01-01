package router_test

import (
	"encoding/json"
	"net/http"
	"testing"
	"time"

	"github.com/gofiber/fiber/v2"

	"bisa/internal/repository"
	"bisa/internal/router"
)

func newMagicLinkApp(t *testing.T) (*fiber.App, *repository.InMemoryMagicLinkRepository) {
	t.Helper()
	users := repository.NewInMemoryUserRepository()
	roles := repository.NewInMemoryRoleRepository()
	magicLinks := repository.NewInMemoryMagicLinkRepository()
	testVerifications = repository.NewInMemoryEmailVerificationRepository()
	app := router.New(testConfig(), router.Dependencies{
		Users:          users,
		Stores:         repository.NewInMemoryStoreRepository(),
		Roles:          roles,
		Invites:        repository.NewInMemoryInviteRepositoryWithUsers(users, roles),
		Sessions:       repository.NewInMemorySessionRepository(),
		MagicLinks:     magicLinks,
		Verifications:  testVerifications,
		DesktopSync:    repository.NewInMemoryDesktopSyncRepository(),
		SessionTTL:     time.Hour,
		DefaultStoreID: "00000000-0000-4000-8000-000000000001",
	})
	return app, magicLinks
}

func TestMagicLinkRequestUnknownEmailReturnsSent(t *testing.T) {
	app := newTestApp(t)

	resp, body := doRequest(t, app, http.MethodPost, "/api/v1/auth/magic-link",
		`{"email":"tidak-ada@example.com"}`)
	if resp.StatusCode != fiber.StatusOK {
		t.Fatalf("want 200, got %d (%+v)", resp.StatusCode, body.Error)
	}
	var data struct {
		Sent bool `json:"sent"`
	}
	if err := json.Unmarshal(body.Data, &data); err != nil || !data.Sent {
		t.Fatalf("want sent=true, got %+v (err=%v)", data, err)
	}
}

func TestMagicLinkRequestValidation(t *testing.T) {
	app := newTestApp(t)

	resp, body := doRequest(t, app, http.MethodPost, "/api/v1/auth/magic-link",
		`{"email":"bukan-email"}`)
	if resp.StatusCode != fiber.StatusUnprocessableEntity {
		t.Fatalf("want 422, got %d (%+v)", resp.StatusCode, body.Error)
	}
	if body.Error == nil || body.Error.Code != "VALIDATION_ERROR" {
		t.Fatalf("want VALIDATION_ERROR, got %+v", body.Error)
	}
}

func TestMagicLinkRequestWithoutSMTPFails(t *testing.T) {
	app := newTestApp(t)
	registerOwner(t, app, "budi@example.com")

	resp, body := doRequest(t, app, http.MethodPost, "/api/v1/auth/magic-link",
		`{"email":"budi@example.com"}`)
	if resp.StatusCode != fiber.StatusBadGateway {
		t.Fatalf("want 502, got %d (%+v)", resp.StatusCode, body.Error)
	}
	if body.Error == nil || body.Error.Code != "EMAIL_FAILED" {
		t.Fatalf("want EMAIL_FAILED, got %+v", body.Error)
	}
}

func TestMagicLinkVerifyCreatesSession(t *testing.T) {
	app, magicLinks := newMagicLinkApp(t)
	owner := registerOwner(t, app, "budi@example.com")

	if err := magicLinks.Create(t.Context(), "budi@example.com", "token-valid", time.Now().Add(15*time.Minute)); err != nil {
		t.Fatalf("create token: %v", err)
	}

	resp, body := doRequest(t, app, http.MethodPost, "/api/v1/auth/magic-link/verify",
		`{"token":"token-valid"}`)
	if resp.StatusCode != fiber.StatusOK {
		t.Fatalf("verify: want 200, got %d (%+v)", resp.StatusCode, body.Error)
	}
	var session sessionPayload
	if err := json.Unmarshal(body.Data, &session); err != nil {
		t.Fatalf("decode session: %v", err)
	}
	if session.Token == "" || session.User.ID != owner.User.ID || session.Store.ID != owner.Store.ID {
		t.Fatalf("unexpected session: %+v", session)
	}

	// Token yang sama tidak bisa dipakai lagi.
	resp, body = doRequest(t, app, http.MethodPost, "/api/v1/auth/magic-link/verify",
		`{"token":"token-valid"}`)
	if resp.StatusCode != fiber.StatusUnauthorized {
		t.Fatalf("reuse token: want 401, got %d (%+v)", resp.StatusCode, body.Error)
	}
	if body.Error == nil || body.Error.Code != "TOKEN_ALREADY_USED" {
		t.Fatalf("reuse token: want TOKEN_ALREADY_USED, got %+v", body.Error)
	}
}

func TestMagicLinkVerifyErrors(t *testing.T) {
	app, magicLinks := newMagicLinkApp(t)
	registerOwner(t, app, "budi@example.com")

	if err := magicLinks.Create(t.Context(), "budi@example.com", "token-expired", time.Now().Add(-time.Minute)); err != nil {
		t.Fatalf("create expired token: %v", err)
	}

	cases := []struct {
		name   string
		body   string
		status int
		code   string
	}{
		{name: "expired", body: `{"token":"token-expired"}`, status: fiber.StatusUnauthorized, code: "TOKEN_EXPIRED"},
		{name: "unknown", body: `{"token":"token-unknown"}`, status: fiber.StatusUnauthorized, code: "TOKEN_INVALID"},
		{name: "empty", body: `{}`, status: fiber.StatusUnauthorized, code: "TOKEN_INVALID"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			resp, body := doRequest(t, app, http.MethodPost, "/api/v1/auth/magic-link/verify", tc.body)
			if resp.StatusCode != tc.status {
				t.Fatalf("want %d, got %d (%+v)", tc.status, resp.StatusCode, body.Error)
			}
			if body.Error == nil || body.Error.Code != tc.code {
				t.Fatalf("want %s, got %+v", tc.code, body.Error)
			}
		})
	}
}
