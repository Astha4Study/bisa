package router_test

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"net/url"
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
	Token      string      `json:"token"`
	ExpiresAt  time.Time   `json:"expires_at"`
	JoinStatus string      `json:"join_status"`
	User       model.User  `json:"user"`
	Store      model.Store `json:"store"`
	Role       model.Role  `json:"role"`
	Workspace  struct {
		ID       string `json:"id"`
		Name     string `json:"name"`
		Slug     string `json:"slug"`
		RoleName string `json:"role_name"`
		Plan     string `json:"plan"`
	} `json:"workspace"`
}

var testVerifications *repository.InMemoryEmailVerificationRepository

func newTestApp(t *testing.T) *fiber.App {
	t.Helper()
	users := repository.NewInMemoryUserRepository()
	roles := repository.NewInMemoryRoleRepository()
	testVerifications = repository.NewInMemoryEmailVerificationRepository()
	testSetupApp = nil
	return router.New(testConfig(), router.Dependencies{
		Users:          users,
		Stores:         repository.NewInMemoryStoreRepository(),
		Roles:          roles,
		Invites:        repository.NewInMemoryInviteRepositoryWithUsers(users, roles),
		Sessions:       repository.NewInMemorySessionRepository(),
		MagicLinks:     repository.NewInMemoryMagicLinkRepository(),
		Verifications:  testVerifications,
		DesktopSync:    repository.NewInMemoryDesktopSyncRepository(),
		Gateway:        repository.NewInMemoryGatewayRepository(),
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

// testSetupApp is an unlimited-limit sibling app sharing the same in-memory
// repos, used for setup steps in rate-limit tests. nil means use the app itself.
var testSetupApp *fiber.App

// registerOwner creates an owner workspace, verifies the email with the token
// from the in-memory verification repo, and returns the bearer session.
func registerOwner(t *testing.T, app *fiber.App, email string) sessionPayload {
	t.Helper()
	target := app
	if testSetupApp != nil {
		target = testSetupApp
	}

	resp, body := doRequest(t, target, http.MethodPost, "/api/v1/auth/register",
		`{"name":"Budi Santoso","email":"`+email+`","password":"bisa-test-password","role":"owner","business_name":"Warung Bakso Berkah","approval_pin":"1234"}`)
	if resp.StatusCode != fiber.StatusCreated {
		t.Fatalf("register: want 201, got %d (%+v)", resp.StatusCode, body.Error)
	}

	var session sessionPayload
	if err := json.Unmarshal(body.Data, &session); err != nil {
		t.Fatalf("decode register: %v", err)
	}

	if session.Token == "" {
		// Pendaftaran owner harus verifikasi email dulu.
		token := testVerifications.LastTokenFor(strings.ToLower(email))
		if token == "" {
			t.Fatal("register: want verification token")
		}
		resp, body = doRequest(t, target, http.MethodPost, "/api/v1/auth/verify-email/confirm",
			`{"token":"`+token+`"}`)
		if resp.StatusCode != fiber.StatusOK {
			t.Fatalf("verify email: want 200, got %d (%+v)", resp.StatusCode, body.Error)
		}
		if err := json.Unmarshal(body.Data, &session); err != nil {
			t.Fatalf("decode verify email: %v", err)
		}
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
	if session.User.Avatar == "" {
		t.Fatal("register: want default random avatar")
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
	registered := registerOwner(t, app, "budi@example.com")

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
	if session.User.Avatar != registered.User.Avatar {
		t.Fatalf("login: want avatar %q preserved, got %q", registered.User.Avatar, session.User.Avatar)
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

	// Update with avatar
	resp, body = doAuthRequest(t, app, http.MethodPut, "/api/v1/users/"+created.ID,
		`{"name":"Budi Updated","email":"budi2@example.com","avatar":"01-pria-pemilik"}`, token)
	if resp.StatusCode != fiber.StatusOK {
		t.Fatalf("update: want 200, got %d (%+v)", resp.StatusCode, body.Error)
	}
	var updated model.User
	if err := json.Unmarshal(body.Data, &updated); err != nil {
		t.Fatalf("decode updated user: %v", err)
	}
	if updated.Name != "Budi Updated" || updated.Email != "budi2@example.com" || updated.Avatar != "01-pria-pemilik" {
		t.Fatalf("update: unexpected user %+v", updated)
	}

	// Update without avatar keeps the saved avatar
	resp, body = doAuthRequest(t, app, http.MethodPut, "/api/v1/users/"+created.ID,
		`{"name":"Budi Updated","email":"budi2@example.com"}`, token)
	if resp.StatusCode != fiber.StatusOK {
		t.Fatalf("update without avatar: want 200, got %d (%+v)", resp.StatusCode, body.Error)
	}
	if err := json.Unmarshal(body.Data, &updated); err != nil {
		t.Fatalf("decode updated user: %v", err)
	}
	if updated.Avatar != "01-pria-pemilik" {
		t.Fatalf("update without avatar: want preserved avatar, got %q", updated.Avatar)
	}

	// Reject unknown avatar
	resp, body = doAuthRequest(t, app, http.MethodPut, "/api/v1/users/"+created.ID,
		`{"name":"Budi Updated","email":"budi2@example.com","avatar":"tidak-ada"}`, token)
	if resp.StatusCode != fiber.StatusUnprocessableEntity {
		t.Fatalf("invalid avatar: want 422, got %d (%+v)", resp.StatusCode, body.Error)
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

type invitationPayload struct {
	ID    string `json:"id"`
	Email string `json:"email"`
	Link  string `json:"link"`
}

func createInvite(t *testing.T, app *fiber.App, ownerToken, email string) string {
	t.Helper()

	resp, body := doAuthRequest(t, app, http.MethodPost, "/api/v1/invitations",
		`{"email":"`+email+`","permissions":["transaksi"]}`, ownerToken)
	if resp.StatusCode != fiber.StatusCreated {
		t.Fatalf("create invite: want 201, got %d (%+v)", resp.StatusCode, body.Error)
	}
	var invite invitationPayload
	if err := json.Unmarshal(body.Data, &invite); err != nil {
		t.Fatalf("decode invite: %v", err)
	}
	u, err := url.Parse(invite.Link)
	if err != nil {
		t.Fatalf("parse invite link: %v", err)
	}
	code := u.Query().Get("invite")
	if code == "" {
		t.Fatalf("invite link missing code: %q", invite.Link)
	}
	return code
}

func TestStaffJoinWaitsForOwnerApproval(t *testing.T) {
	app := newTestApp(t)
	owner := registerOwner(t, app, "budi@example.com")
	code := createInvite(t, app, owner.Token, "siti@example.com")

	resp, body := doRequest(t, app, http.MethodPost, "/api/v1/auth/register",
		`{"name":"Siti","email":"siti@example.com","password":"bisa-test-password","role":"staff","invite_code":"`+code+`"}`)
	if resp.StatusCode != fiber.StatusCreated {
		t.Fatalf("register staff: want 201, got %d (%+v)", resp.StatusCode, body.Error)
	}
	var staff sessionPayload
	if err := json.Unmarshal(body.Data, &staff); err != nil {
		t.Fatalf("decode register staff: %v", err)
	}
	if staff.JoinStatus != "pending" || staff.Role.Name != "" {
		t.Fatalf("new staff must wait without role: status=%q role=%q", staff.JoinStatus, staff.Role.Name)
	}
	if staff.Store.ID != owner.Store.ID || staff.Store.Type != "" {
		t.Fatalf("staff store: want owner store %s, got %+v", owner.Store.ID, staff.Store)
	}

	resp, body = doAuthRequest(t, app, http.MethodGet, "/api/v1/auth/join-status", "", staff.Token)
	if resp.StatusCode != fiber.StatusOK {
		t.Fatalf("join status: want 200, got %d (%+v)", resp.StatusCode, body.Error)
	}
	var status struct {
		Status string `json:"status"`
	}
	if err := json.Unmarshal(body.Data, &status); err != nil || status.Status != "pending" {
		t.Fatalf("join status: want pending, got %+v (err=%v)", status, err)
	}

	resp, body = doAuthRequest(t, app, http.MethodPut, "/api/v1/store",
		`{"name":"Warung Siti","type":"ritel","address":"Jl. Melati 1"}`, staff.Token)
	if resp.StatusCode != fiber.StatusForbidden {
		t.Fatalf("pending staff update store: want 403, got %d (%+v)", resp.StatusCode, body.Error)
	}

	resp, body = doAuthRequest(t, app, http.MethodGet, "/api/v1/invitations/join-requests", "", owner.Token)
	if resp.StatusCode != fiber.StatusOK {
		t.Fatalf("list join requests: want 200, got %d (%+v)", resp.StatusCode, body.Error)
	}
	var requests []model.StoreJoinRequest
	if err := json.Unmarshal(body.Data, &requests); err != nil || len(requests) != 1 {
		t.Fatalf("pending request: want one request, got %d (err=%v)", len(requests), err)
	}
	if requests[0].Email != "siti@example.com" {
		t.Fatalf("pending request email: got %q", requests[0].Email)
	}

	resp, body = doAuthRequest(t, app, http.MethodPost, "/api/v1/invitations/join-requests/"+requests[0].ID+"/approve", "", owner.Token)
	if resp.StatusCode != fiber.StatusOK {
		t.Fatalf("approve join request: want 200, got %d (%+v)", resp.StatusCode, body.Error)
	}

	resp, body = doAuthRequest(t, app, http.MethodGet, "/api/v1/auth/me", "", staff.Token)
	if resp.StatusCode != fiber.StatusOK {
		t.Fatalf("staff me after approval: want 200, got %d (%+v)", resp.StatusCode, body.Error)
	}
	var me struct {
		Store      model.Store `json:"store"`
		Role       model.Role  `json:"role"`
		JoinStatus string      `json:"join_status"`
	}
	if err := json.Unmarshal(body.Data, &me); err != nil {
		t.Fatalf("decode staff me: %v", err)
	}
	if me.Role.Name != "staff" || me.JoinStatus != "approved" {
		t.Fatalf("approval did not activate staff: role=%q status=%q", me.Role.Name, me.JoinStatus)
	}

	resp, body = doAuthRequest(t, app, http.MethodPut, "/api/v1/store",
		`{"name":"Warung Siti","type":"ritel","address":"Jl. Melati 1"}`, staff.Token)
	if resp.StatusCode != fiber.StatusForbidden {
		t.Fatalf("approved staff update store: want 403, got %d (%+v)", resp.StatusCode, body.Error)
	}
	resp, body = doAuthRequest(t, app, http.MethodPost, "/api/v1/invitations",
		`{"email":"baru@example.com","permissions":["transaksi"]}`, staff.Token)
	if resp.StatusCode != fiber.StatusForbidden {
		t.Fatalf("staff create invite: want 403, got %d (%+v)", resp.StatusCode, body.Error)
	}
}

func TestMembersSummaryVisibleToStaff(t *testing.T) {
	app := newTestApp(t)
	owner := registerOwner(t, app, "budi@example.com")
	code := createInvite(t, app, owner.Token, "siti@example.com")

	resp, body := doRequest(t, app, http.MethodPost, "/api/v1/auth/register",
		`{"name":"Siti","email":"siti@example.com","password":"bisa-test-password","role":"staff","invite_code":"`+code+`"}`)
	if resp.StatusCode != fiber.StatusCreated {
		t.Fatalf("register staff: want 201, got %d (%+v)", resp.StatusCode, body.Error)
	}
	var staff sessionPayload
	if err := json.Unmarshal(body.Data, &staff); err != nil {
		t.Fatalf("decode register staff: %v", err)
	}

	_, body = doAuthRequest(t, app, http.MethodGet, "/api/v1/invitations/join-requests", "", owner.Token)
	var requests []model.StoreJoinRequest
	if err := json.Unmarshal(body.Data, &requests); err != nil || len(requests) != 1 {
		t.Fatalf("pending request: want one request, got %d (err=%v)", len(requests), err)
	}
	resp, body = doAuthRequest(t, app, http.MethodPost, "/api/v1/invitations/join-requests/"+requests[0].ID+"/approve", "", owner.Token)
	if resp.StatusCode != fiber.StatusOK {
		t.Fatalf("approve join request: want 200, got %d (%+v)", resp.StatusCode, body.Error)
	}

	resp, body = doAuthRequest(t, app, http.MethodGet, "/api/v1/members", "", staff.Token)
	if resp.StatusCode != fiber.StatusOK {
		t.Fatalf("staff members: want 200, got %d (%+v)", resp.StatusCode, body.Error)
	}
	var members []struct {
		ID       string `json:"id"`
		Name     string `json:"name"`
		Role     string `json:"role"`
		IsActive bool   `json:"is_active"`
		IsSelf   bool   `json:"is_self"`
	}
	if err := json.Unmarshal(body.Data, &members); err != nil {
		t.Fatalf("decode members: %v", err)
	}
	if len(members) != 2 {
		t.Fatalf("want owner and staff, got %+v", members)
	}
	var pemilik, diri bool
	for _, member := range members {
		switch member.Role {
		case "owner":
			pemilik = member.Name == owner.User.Name
		case "staff":
			diri = member.IsSelf && member.Name == "Siti"
		}
	}
	if !pemilik || !diri {
		t.Fatalf("members summary incomplete: %+v", members)
	}

	// Staf tetap tidak boleh memakai endpoint kelola anggota.
	resp, body = doAuthRequest(t, app, http.MethodGet, "/api/v1/users", "", staff.Token)
	if resp.StatusCode != fiber.StatusForbidden {
		t.Fatalf("staff list users: want 403, got %d (%+v)", resp.StatusCode, body.Error)
	}

	resp, body = doAuthRequest(t, app, http.MethodGet, "/api/v1/members", "", "")
	if resp.StatusCode != fiber.StatusUnauthorized {
		t.Fatalf("anonymous members: want 401, got %d (%+v)", resp.StatusCode, body.Error)
	}
}

func TestInviteRejectsRegisteredEmail(t *testing.T) {
	app := newTestApp(t)
	owner := registerOwner(t, app, "budi@example.com")
	registerOwner(t, app, "siti@example.com")

	for _, email := range []string{"budi@example.com", "siti@example.com"} {
		resp, body := doAuthRequest(t, app, http.MethodPost, "/api/v1/invitations",
			`{"email":"`+email+`","permissions":["transaksi"]}`, owner.Token)
		if resp.StatusCode != fiber.StatusConflict {
			t.Fatalf("invite %s: want 409, got %d (%+v)", email, resp.StatusCode, body.Error)
		}
		if body.Error == nil || body.Error.Code != "EMAIL_TAKEN" {
			t.Fatalf("invite %s: want EMAIL_TAKEN, got %+v", email, body.Error)
		}
	}
}

func TestStaffRegistrationRejectsEmailRegisteredAfterInvite(t *testing.T) {
	app := newTestApp(t)
	owner := registerOwner(t, app, "budi@example.com")
	code := createInvite(t, app, owner.Token, "calon@example.com")

	calon := registerOwner(t, app, "calon@example.com")

	resp, body := doRequest(t, app, http.MethodPost, "/api/v1/auth/register",
		`{"name":"Calon","email":"calon@example.com","password":"bisa-test-password","role":"staff","invite_code":"`+code+`"}`)
	if resp.StatusCode != fiber.StatusConflict {
		t.Fatalf("register staff existing email: want 409, got %d (%+v)", resp.StatusCode, body.Error)
	}
	if body.Error == nil || body.Error.Code != "EMAIL_TAKEN" {
		t.Fatalf("register staff existing email: want EMAIL_TAKEN, got %+v", body.Error)
	}

	resp, body = doRequest(t, app, http.MethodPost, "/api/v1/auth/login",
		`{"email":"calon@example.com","password":"bisa-test-password"}`)
	if resp.StatusCode != fiber.StatusOK {
		t.Fatalf("calon login: want 200, got %d (%+v)", resp.StatusCode, body.Error)
	}
	var logged sessionPayload
	if err := json.Unmarshal(body.Data, &logged); err != nil {
		t.Fatalf("decode calon login: %v", err)
	}
	if logged.Role.Name != "owner" || logged.Store.ID != calon.Store.ID {
		t.Fatalf("calon account changed: want owner store %s, got %+v", calon.Store.ID, logged)
	}
}

func TestStoreProfileValidationAndOptionalAddress(t *testing.T) {
	app := newTestApp(t)
	owner := registerOwner(t, app, "budi@example.com")

	resp, body := doAuthRequest(t, app, http.MethodPut, "/api/v1/store",
		`{"name":"Bengkel Maju","type":"Bengkel / Otomotif"}`, owner.Token)
	if resp.StatusCode != fiber.StatusOK {
		t.Fatalf("custom type without address: want 200, got %d (%+v)", resp.StatusCode, body.Error)
	}
	var store model.Store
	if err := json.Unmarshal(body.Data, &store); err != nil {
		t.Fatalf("decode store: %v", err)
	}
	if store.Name != "Bengkel Maju" || store.Type != "Bengkel / Otomotif" || store.Address != "" {
		t.Fatalf("unexpected store profile: %+v", store)
	}

	invalid := []struct {
		name string
		body string
	}{
		{name: "empty name", body: `{"name":"   ","type":"ritel"}`},
		{name: "empty type", body: `{"name":"Bengkel Maju","type":"   "}`},
		{name: "type too long", body: `{"name":"Bengkel Maju","type":"` + strings.Repeat("a", 101) + `"}`},
		{name: "address too long", body: `{"name":"Bengkel Maju","type":"ritel","address":"` + strings.Repeat("a", 501) + `"}`},
	}
	for _, tc := range invalid {
		resp, body := doAuthRequest(t, app, http.MethodPut, "/api/v1/store", tc.body, owner.Token)
		if resp.StatusCode != fiber.StatusUnprocessableEntity {
			t.Fatalf("%s: want 422, got %d (%+v)", tc.name, resp.StatusCode, body.Error)
		}
		if body.Error == nil || body.Error.Code != "VALIDATION_ERROR" {
			t.Fatalf("%s: want VALIDATION_ERROR, got %+v", tc.name, body.Error)
		}
	}

	resp, body = doAuthRequest(t, app, http.MethodPut, "/api/v1/store",
		`{"name":"Bengkel Maju","type":"ritel","address":"Jl. Melati 1"}`, owner.Token)
	if resp.StatusCode != fiber.StatusOK {
		t.Fatalf("update with address: want 200, got %d (%+v)", resp.StatusCode, body.Error)
	}
	if err := json.Unmarshal(body.Data, &store); err != nil {
		t.Fatalf("decode store with address: %v", err)
	}
	if store.Address != "Jl. Melati 1" {
		t.Fatalf("want address saved, got %+v", store)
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

func TestSignedDevicesLifecycle(t *testing.T) {
	app := newTestApp(t)
	owner := registerOwner(t, app, "budi@example.com")

	// Tandai sesi saat ini sebagai perangkat desktop.
	resp, body := doAuthRequest(t, app, http.MethodPost, "/api/v1/devices",
		`{"name":"Laptop Kasir","type":"desktop"}`, owner.Token)
	if resp.StatusCode != fiber.StatusNoContent {
		t.Fatalf("register device: want 204, got %d (%+v)", resp.StatusCode, body.Error)
	}

	// Login kedua membuat sesi web baru.
	resp, body = doRequest(t, app, http.MethodPost, "/api/v1/auth/login",
		`{"email":"budi@example.com","password":"bisa-test-password"}`)
	if resp.StatusCode != fiber.StatusOK {
		t.Fatalf("login: want 200, got %d (%+v)", resp.StatusCode, body.Error)
	}
	var second sessionPayload
	if err := json.Unmarshal(body.Data, &second); err != nil {
		t.Fatalf("decode login: %v", err)
	}

	resp, body = doAuthRequest(t, app, http.MethodGet, "/api/v1/devices", "", owner.Token)
	if resp.StatusCode != fiber.StatusOK {
		t.Fatalf("list devices: want 200, got %d (%+v)", resp.StatusCode, body.Error)
	}
	var devices []struct {
		ID         string `json:"id"`
		DeviceName string `json:"device_name"`
		DeviceType string `json:"device_type"`
		Current    bool   `json:"current"`
	}
	if err := json.Unmarshal(body.Data, &devices); err != nil {
		t.Fatalf("decode devices: %v", err)
	}
	if len(devices) != 2 {
		t.Fatalf("want 2 devices, got %d (%+v)", len(devices), devices)
	}
	var desktopID string
	var webID string
	for _, d := range devices {
		if d.DeviceName == "Laptop Kasir" && d.DeviceType == "desktop" && d.Current {
			desktopID = d.ID
		}
		if d.DeviceType == "web" && !d.Current {
			webID = d.ID
		}
	}
	if desktopID == "" || webID == "" {
		t.Fatalf("want desktop(current) and web device, got %+v", devices)
	}

	// Mencabut perangkat lain membuat tokennya tidak berlaku.
	resp, body = doAuthRequest(t, app, http.MethodDelete, "/api/v1/devices/"+webID, "", owner.Token)
	if resp.StatusCode != fiber.StatusNoContent {
		t.Fatalf("revoke device: want 204, got %d (%+v)", resp.StatusCode, body.Error)
	}
	resp, body = doAuthRequest(t, app, http.MethodGet, "/api/v1/auth/me", "", second.Token)
	if resp.StatusCode != fiber.StatusUnauthorized {
		t.Fatalf("revoked token: want 401, got %d (%+v)", resp.StatusCode, body.Error)
	}

	resp, body = doAuthRequest(t, app, http.MethodDelete, "/api/v1/devices/tidak-ada", "", owner.Token)
	if resp.StatusCode != fiber.StatusNotFound {
		t.Fatalf("unknown device: want 404, got %d (%+v)", resp.StatusCode, body.Error)
	}
}
