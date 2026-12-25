package router_test

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/gofiber/fiber/v2"

	"bisa/internal/config"
	"bisa/internal/model"
	"bisa/internal/repository"
	"bisa/internal/router"
)

type apiError struct {
	Code    string `json:"code"`
	Message string `json:"message"`
	Details []struct {
		Field   string `json:"field"`
		Message string `json:"message"`
	} `json:"details"`
}

type apiResponse struct {
	Success   bool            `json:"success"`
	Data      json.RawMessage `json:"data"`
	Error     *apiError       `json:"error"`
	Meta      json.RawMessage `json:"meta"`
	RequestID string          `json:"request_id"`
}

type sessionPayload struct {
	Token     string      `json:"token"`
	ExpiresAt time.Time   `json:"expires_at"`
	User      model.User  `json:"user"`
	Store     model.Store `json:"store"`
	Role      model.Role  `json:"role"`
	Workspace struct {
		ID       string `json:"id"`
		Name     string `json:"name"`
		Slug     string `json:"slug"`
		RoleName string `json:"role_name"`
		Plan     string `json:"plan"`
	} `json:"workspace"`
}

func newTestApp(t *testing.T) *fiber.App {
	t.Helper()
	return router.New(testConfig(), router.Dependencies{
		Users:          repository.NewInMemoryUserRepository(),
		Stores:         repository.NewInMemoryStoreRepository(),
		Roles:          repository.NewInMemoryRoleRepository(),
		Invites:        repository.NewInMemoryInviteRepository(),
		Sessions:       repository.NewInMemorySessionRepository(),
		SessionTTL:     time.Hour,
		DefaultStoreID: "00000000-0000-4000-8000-000000000001",
	})
}

func testConfig() *config.Config {
	return &config.Config{
		AppName:          "bisa-api-test",
		Env:              "test",
		Host:             "127.0.0.1",
		Port:             "0",
		ReadTimeout:      time.Second,
		WriteTimeout:     time.Second,
		IdleTimeout:      time.Second,
		ShutdownTimeout:  time.Second,
		BodyLimit:        1 << 20,
		CORSAllowOrigins: "http://localhost:3000",
		RateLimitMax:     10000,
		RateLimitWindow:  time.Minute,
		ServeClient:      false,
	}
}

func doRequest(t *testing.T, app *fiber.App, method, path, body string) (*http.Response, apiResponse) {
	t.Helper()
	return doAuthRequest(t, app, method, path, body, "")
}

func doAuthRequest(t *testing.T, app *fiber.App, method, path, body, token string) (*http.Response, apiResponse) {
	t.Helper()

	req := httptest.NewRequest(method, path, strings.NewReader(body))
	if body != "" {
		req.Header.Set("Content-Type", "application/json")
	}
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}

	resp, err := app.Test(req, 5000)
	if err != nil {
		t.Fatalf("%s %s: %v", method, path, err)
	}
	defer resp.Body.Close()

	var parsed apiResponse
	if resp.StatusCode != fiber.StatusNoContent {
		if err := json.NewDecoder(resp.Body).Decode(&parsed); err != nil {
			t.Fatalf("%s %s: decode response: %v", method, path, err)
		}
	}
	return resp, parsed
}

// registerOwner creates an owner workspace and returns the bearer token.
func registerOwner(t *testing.T, app *fiber.App, email string) sessionPayload {
	t.Helper()

	resp, body := doRequest(t, app, http.MethodPost, "/api/v1/auth/register",
		`{"name":"Budi Santoso","email":"`+email+`","password":"bisa-test-password","role":"owner","business_name":"Warung Bakso Berkah","approval_pin":"1234"}`)
	if resp.StatusCode != fiber.StatusCreated {
		t.Fatalf("register: want 201, got %d (%+v)", resp.StatusCode, body.Error)
	}

	var session sessionPayload
	if err := json.Unmarshal(body.Data, &session); err != nil {
		t.Fatalf("decode register: %v", err)
	}
	if session.Token == "" {
		t.Fatal("register: want bearer token")
	}
	return session
}

func TestHealthCheck(t *testing.T) {
	app := newTestApp(t)

	resp, body := doRequest(t, app, http.MethodGet, "/health", "")
	if resp.StatusCode != fiber.StatusOK {
		t.Fatalf("want 200, got %d", resp.StatusCode)
	}
	if !body.Success {
		t.Fatal("want success=true")
	}
	if body.RequestID == "" {
		t.Fatal("want request_id in response")
	}
	if resp.Header.Get(fiber.HeaderXRequestID) == "" {
		t.Fatal("want X-Request-Id header")
	}
}

func TestRegisterCreatesWorkspaceAndSession(t *testing.T) {
	app := newTestApp(t)

	session := registerOwner(t, app, "Budi@Example.com")
	if session.User.Email != "budi@example.com" {
		t.Fatalf("want normalized email, got %q", session.User.Email)
	}
	if session.User.Role != "owner" {
		t.Fatalf("want owner role, got %q", session.User.Role)
	}
	if session.User.PasswordHash != "" {
		t.Fatal("password hash must not be serialized")
	}
	if session.Store.Slug != "warung-bakso-berkah" {
		t.Fatalf("want slug warung-bakso-berkah, got %q", session.Store.Slug)
	}
	if session.Role.Name != "owner" || len(session.Role.Permissions) == 0 {
		t.Fatalf("want owner RBAC role with permissions, got %+v", session.Role)
	}
	if session.Workspace.RoleName != "owner" || session.Workspace.Name == "" {
		t.Fatalf("want workspace summary, got %+v", session.Workspace)
	}

	// The token must authenticate /auth/me and expose the same store.
	resp, body := doAuthRequest(t, app, http.MethodGet, "/api/v1/auth/me", "", session.Token)
	if resp.StatusCode != fiber.StatusOK {
		t.Fatalf("me: want 200, got %d (%+v)", resp.StatusCode, body.Error)
	}
	var me struct {
		User  model.User  `json:"user"`
		Store model.Store `json:"store"`
		Role  model.Role  `json:"role"`
	}
	if err := json.Unmarshal(body.Data, &me); err != nil {
		t.Fatalf("decode me: %v", err)
	}
	if me.Store.ID != session.Store.ID || me.User.ID != session.User.ID {
		t.Fatalf("me: unexpected principal %+v", me)
	}
}

func TestRegisterValidation(t *testing.T) {
	app := newTestApp(t)

	cases := []struct {
		name   string
		body   string
		status int
		code   string
	}{
		{
			name:   "invalid role",
			body:   `{"name":"Budi","email":"a@example.com","password":"bisa-test-password","role":"superadmin","business_name":"Toko"}`,
			status: fiber.StatusUnprocessableEntity,
			code:   "VALIDATION_ERROR",
		},
		{
			name:   "pin not numeric",
			body:   `{"name":"Budi","email":"a@example.com","password":"bisa-test-password","role":"owner","business_name":"Toko","approval_pin":"12ab"}`,
			status: fiber.StatusUnprocessableEntity,
			code:   "VALIDATION_ERROR",
		},
		{
			name:   "staff without invite",
			body:   `{"name":"Siti","email":"siti@example.com","password":"bisa-test-password","role":"staff"}`,
			status: fiber.StatusUnprocessableEntity,
			code:   "INVITE_CODE_REQUIRED",
		},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			resp, body := doRequest(t, app, http.MethodPost, "/api/v1/auth/register", tc.body)
			if resp.StatusCode != tc.status {
				t.Fatalf("want %d, got %d (%+v)", tc.status, resp.StatusCode, body.Error)
			}
			if body.Error == nil || body.Error.Code != tc.code {
				t.Fatalf("want %s, got %+v", tc.code, body.Error)
			}
		})
	}
}

func TestLoginWithRegisteredAccount(t *testing.T) {
	app := newTestApp(t)
	registerOwner(t, app, "budi@example.com")

	resp, body := doRequest(t, app, http.MethodPost, "/api/v1/auth/login",
		`{"email":"BUDI@example.com","password":"bisa-test-password"}`)
	if resp.StatusCode != fiber.StatusOK {
		t.Fatalf("login: want 200, got %d (%+v)", resp.StatusCode, body.Error)
	}
	var session sessionPayload
	if err := json.Unmarshal(body.Data, &session); err != nil {
		t.Fatalf("decode login: %v", err)
	}
	if session.Token == "" {
		t.Fatal("login: want bearer token")
	}

	resp, body = doRequest(t, app, http.MethodPost, "/api/v1/auth/login",
		`{"email":"budi@example.com","password":"wrong-password"}`)
	if resp.StatusCode != fiber.StatusUnauthorized {
		t.Fatalf("bad password: want 401, got %d", resp.StatusCode)
	}
	if body.Error == nil || body.Error.Code != "INVALID_CREDENTIALS" {
		t.Fatalf("bad password: want INVALID_CREDENTIALS, got %+v", body.Error)
	}
}

func TestProtectedRoutesRequireToken(t *testing.T) {
	app := newTestApp(t)

	for _, path := range []string{"/api/v1/auth/me", "/api/v1/users"} {
		resp, body := doRequest(t, app, http.MethodGet, path, "")
		if resp.StatusCode != fiber.StatusUnauthorized {
			t.Fatalf("%s without token: want 401, got %d", path, resp.StatusCode)
		}
		if body.Error == nil || body.Error.Code != "UNAUTHENTICATED" {
			t.Fatalf("%s without token: want UNAUTHENTICATED, got %+v", path, body.Error)
		}
	}

	resp, body := doAuthRequest(t, app, http.MethodGet, "/api/v1/auth/me", "", "not-a-real-token")
	if resp.StatusCode != fiber.StatusUnauthorized {
		t.Fatalf("garbage token: want 401, got %d", resp.StatusCode)
	}
	if body.Error == nil || body.Error.Code != "INVALID_TOKEN" {
		t.Fatalf("garbage token: want INVALID_TOKEN, got %+v", body.Error)
	}
}

func TestLogoutRevokesSession(t *testing.T) {
	app := newTestApp(t)
	session := registerOwner(t, app, "budi@example.com")

	resp, _ := doAuthRequest(t, app, http.MethodPost, "/api/v1/auth/logout", "", session.Token)
	if resp.StatusCode != fiber.StatusNoContent {
		t.Fatalf("logout: want 204, got %d", resp.StatusCode)
	}

	resp, body := doAuthRequest(t, app, http.MethodGet, "/api/v1/auth/me", "", session.Token)
	if resp.StatusCode != fiber.StatusUnauthorized {
		t.Fatalf("me after logout: want 401, got %d", resp.StatusCode)
	}
	if body.Error == nil || body.Error.Code != "INVALID_TOKEN" {
		t.Fatalf("me after logout: want INVALID_TOKEN, got %+v", body.Error)
	}
}

func TestUserLifecycle(t *testing.T) {
	app := newTestApp(t)
	session := registerOwner(t, app, "budi@example.com")
	token := session.Token

	// Create (the owner holds user.manage).
	resp, body := doAuthRequest(t, app, http.MethodPost, "/api/v1/users",
		`{"name":"Budi Santoso","email":"Budi2@Example.com","password":"bisa-test-password"}`, token)
	if resp.StatusCode != fiber.StatusCreated {
		t.Fatalf("create: want 201, got %d (%+v)", resp.StatusCode, body.Error)
	}
	var created model.User
	if err := json.Unmarshal(body.Data, &created); err != nil {
		t.Fatalf("decode created user: %v", err)
	}
	if created.ID == "" {
		t.Fatal("create: want generated id")
	}
	if created.Email != "budi2@example.com" {
		t.Fatalf("create: want normalized email, got %q", created.Email)
	}

	// List
	resp, body = doAuthRequest(t, app, http.MethodGet, "/api/v1/users", "", token)
	if resp.StatusCode != fiber.StatusOK {
		t.Fatalf("list: want 200, got %d", resp.StatusCode)
	}
	var users []model.User
	if err := json.Unmarshal(body.Data, &users); err != nil {
		t.Fatalf("decode users: %v", err)
	}
	if len(users) != 2 {
		t.Fatalf("list: want 2 users (owner + created), got %d", len(users))
	}

	// Get by id
	resp, body = doAuthRequest(t, app, http.MethodGet, "/api/v1/users/"+created.ID, "", token)
	if resp.StatusCode != fiber.StatusOK {
		t.Fatalf("get: want 200, got %d", resp.StatusCode)
	}

	// Update
	resp, body = doAuthRequest(t, app, http.MethodPut, "/api/v1/users/"+created.ID,
		`{"name":"Budi Updated","email":"budi2@example.com"}`, token)
	if resp.StatusCode != fiber.StatusOK {
		t.Fatalf("update: want 200, got %d (%+v)", resp.StatusCode, body.Error)
	}
	var updated model.User
	if err := json.Unmarshal(body.Data, &updated); err != nil {
		t.Fatalf("decode updated user: %v", err)
	}
	if updated.Name != "Budi Updated" || updated.Email != "budi2@example.com" {
		t.Fatalf("update: unexpected user %+v", updated)
	}

	// Delete
	resp, _ = doAuthRequest(t, app, http.MethodDelete, "/api/v1/users/"+created.ID, "", token)
	if resp.StatusCode != fiber.StatusNoContent {
		t.Fatalf("delete: want 204, got %d", resp.StatusCode)
	}

	// Get after delete
	resp, body = doAuthRequest(t, app, http.MethodGet, "/api/v1/users/"+created.ID, "", token)
	if resp.StatusCode != fiber.StatusNotFound {
		t.Fatalf("get after delete: want 404, got %d", resp.StatusCode)
	}
	if body.Error == nil || body.Error.Code != "USER_NOT_FOUND" {
		t.Fatalf("get after delete: want USER_NOT_FOUND, got %+v", body.Error)
	}
}

func TestCreateUserValidation(t *testing.T) {
	app := newTestApp(t)
	token := registerOwner(t, app, "budi@example.com").Token

	resp, body := doAuthRequest(t, app, http.MethodPost, "/api/v1/users",
		`{"name":"A","email":"not-an-email","password":"bisa-test-password"}`, token)
	if resp.StatusCode != fiber.StatusUnprocessableEntity {
		t.Fatalf("want 422, got %d", resp.StatusCode)
	}
	if body.Error == nil || body.Error.Code != "VALIDATION_ERROR" {
		t.Fatalf("want VALIDATION_ERROR, got %+v", body.Error)
	}
	fields := map[string]bool{}
	for _, d := range body.Error.Details {
		fields[d.Field] = true
	}
	if !fields["name"] || !fields["email"] {
		t.Fatalf("want details for name and email, got %+v", body.Error.Details)
	}

	resp, body = doAuthRequest(t, app, http.MethodPost, "/api/v1/users", `{invalid json`, token)
	if resp.StatusCode != fiber.StatusBadRequest {
		t.Fatalf("malformed json: want 400, got %d", resp.StatusCode)
	}
	if body.Error == nil || body.Error.Code != "INVALID_REQUEST" {
		t.Fatalf("malformed json: want INVALID_REQUEST, got %+v", body.Error)
	}
}

func TestDuplicateEmail(t *testing.T) {
	app := newTestApp(t)
	token := registerOwner(t, app, "budi@example.com").Token

	payload := `{"name":"Budi Santoso","email":"siti@example.com","password":"bisa-test-password"}`
	if resp, _ := doAuthRequest(t, app, http.MethodPost, "/api/v1/users", payload, token); resp.StatusCode != fiber.StatusCreated {
		t.Fatalf("first create: want 201, got %d", resp.StatusCode)
	}

	resp, body := doAuthRequest(t, app, http.MethodPost, "/api/v1/users",
		`{"name":"Budi Lain","email":"SITI@example.com","password":"bisa-test-password"}`, token)
	if resp.StatusCode != fiber.StatusConflict {
		t.Fatalf("duplicate create: want 409, got %d", resp.StatusCode)
	}
	if body.Error == nil || body.Error.Code != "EMAIL_TAKEN" {
		t.Fatalf("duplicate create: want EMAIL_TAKEN, got %+v", body.Error)
	}
}

func TestUnknownRoute(t *testing.T) {
	app := newTestApp(t)

	resp, body := doRequest(t, app, http.MethodGet, "/api/v1/unknown", "")
	if resp.StatusCode != fiber.StatusNotFound {
		t.Fatalf("want 404, got %d", resp.StatusCode)
	}
	if body.Error == nil || body.Error.Code != "NOT_FOUND" {
		t.Fatalf("want NOT_FOUND, got %+v", body.Error)
	}
}
