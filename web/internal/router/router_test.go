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

func newTestApp(t *testing.T) *fiber.App {
	t.Helper()
	cfg := &config.Config{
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
	return router.New(cfg)
}

func doRequest(t *testing.T, app *fiber.App, method, path, body string) (*http.Response, apiResponse) {
	t.Helper()

	req := httptest.NewRequest(method, path, strings.NewReader(body))
	if body != "" {
		req.Header.Set("Content-Type", "application/json")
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

func TestUserLifecycle(t *testing.T) {
	app := newTestApp(t)

	// Create
	resp, body := doRequest(t, app, http.MethodPost, "/api/v1/users", `{"name":"Budi Santoso","email":"Budi@Example.com","age":25}`)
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
	if created.Email != "budi@example.com" {
		t.Fatalf("create: want normalized email, got %q", created.Email)
	}

	// List
	resp, body = doRequest(t, app, http.MethodGet, "/api/v1/users", "")
	if resp.StatusCode != fiber.StatusOK {
		t.Fatalf("list: want 200, got %d", resp.StatusCode)
	}
	var users []model.User
	if err := json.Unmarshal(body.Data, &users); err != nil {
		t.Fatalf("decode users: %v", err)
	}
	if len(users) != 1 {
		t.Fatalf("list: want 1 user, got %d", len(users))
	}

	// Get by id
	resp, body = doRequest(t, app, http.MethodGet, "/api/v1/users/"+created.ID, "")
	if resp.StatusCode != fiber.StatusOK {
		t.Fatalf("get: want 200, got %d", resp.StatusCode)
	}

	// Update
	resp, body = doRequest(t, app, http.MethodPut, "/api/v1/users/"+created.ID, `{"name":"Budi Updated","email":"budi@example.com","age":26}`)
	if resp.StatusCode != fiber.StatusOK {
		t.Fatalf("update: want 200, got %d (%+v)", resp.StatusCode, body.Error)
	}
	var updated model.User
	if err := json.Unmarshal(body.Data, &updated); err != nil {
		t.Fatalf("decode updated user: %v", err)
	}
	if updated.Name != "Budi Updated" || updated.Age != 26 {
		t.Fatalf("update: unexpected user %+v", updated)
	}

	// Delete
	resp, _ = doRequest(t, app, http.MethodDelete, "/api/v1/users/"+created.ID, "")
	if resp.StatusCode != fiber.StatusNoContent {
		t.Fatalf("delete: want 204, got %d", resp.StatusCode)
	}

	// Get after delete
	resp, body = doRequest(t, app, http.MethodGet, "/api/v1/users/"+created.ID, "")
	if resp.StatusCode != fiber.StatusNotFound {
		t.Fatalf("get after delete: want 404, got %d", resp.StatusCode)
	}
	if body.Error == nil || body.Error.Code != "USER_NOT_FOUND" {
		t.Fatalf("get after delete: want USER_NOT_FOUND, got %+v", body.Error)
	}
}

func TestCreateUserValidation(t *testing.T) {
	app := newTestApp(t)

	resp, body := doRequest(t, app, http.MethodPost, "/api/v1/users", `{"name":"A","email":"not-an-email"}`)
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

	resp, body = doRequest(t, app, http.MethodPost, "/api/v1/users", `{invalid json`)
	if resp.StatusCode != fiber.StatusBadRequest {
		t.Fatalf("malformed json: want 400, got %d", resp.StatusCode)
	}
	if body.Error == nil || body.Error.Code != "INVALID_REQUEST" {
		t.Fatalf("malformed json: want INVALID_REQUEST, got %+v", body.Error)
	}
}

func TestDuplicateEmail(t *testing.T) {
	app := newTestApp(t)

	payload := `{"name":"Budi Santoso","email":"budi@example.com","age":25}`
	if resp, _ := doRequest(t, app, http.MethodPost, "/api/v1/users", payload); resp.StatusCode != fiber.StatusCreated {
		t.Fatalf("first create: want 201, got %d", resp.StatusCode)
	}

	resp, body := doRequest(t, app, http.MethodPost, "/api/v1/users", `{"name":"Budi Lain","email":"BUDI@example.com","age":30}`)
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
