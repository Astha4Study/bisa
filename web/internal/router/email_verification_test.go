package router_test

import (
	"encoding/json"
	"net/http"
	"strings"
	"testing"
	"time"

	"github.com/gofiber/fiber/v2"
)

func TestRegisterOwnerReturnsVerificationPending(t *testing.T) {
	app := newTestApp(t)

	resp, body := doRequest(t, app, http.MethodPost, "/api/v1/auth/register",
		`{"name":"Budi Santoso","email":"Budi@Example.com","password":"bisa-test-password","role":"owner","business_name":"Warung Bakso Berkah","approval_pin":"1234"}`)
	if resp.StatusCode != fiber.StatusCreated {
		t.Fatalf("register: want 201, got %d (%+v)", resp.StatusCode, body.Error)
	}
	var data struct {
		Sent       bool   `json:"sent"`
		Email      string `json:"email"`
		Token      string `json:"token"`
		EmailError string `json:"email_error"`
	}
	if err := json.Unmarshal(body.Data, &data); err != nil {
		t.Fatalf("decode register: %v", err)
	}
	if data.Token != "" {
		t.Fatalf("register: want no session token before verification, got %q", data.Token)
	}
	if data.Email != "budi@example.com" {
		t.Fatalf("register: want normalized email, got %q", data.Email)
	}
	if data.Sent || data.EmailError == "" {
		t.Fatalf("tanpa SMTP: want sent=false with email_error, got %+v", data)
	}
	if token := testVerifications.LastTokenFor("budi@example.com"); token == "" {
		t.Fatal("register: want stored verification token")
	}
}

func TestLoginRejectsUnverifiedEmail(t *testing.T) {
	app := newTestApp(t)
	doRequest(t, app, http.MethodPost, "/api/v1/auth/register",
		`{"name":"Budi Santoso","email":"budi@example.com","password":"bisa-test-password","role":"owner","business_name":"Warung Bakso Berkah","approval_pin":"1234"}`)

	resp, body := doRequest(t, app, http.MethodPost, "/api/v1/auth/login",
		`{"email":"budi@example.com","password":"bisa-test-password"}`)
	if resp.StatusCode != fiber.StatusForbidden {
		t.Fatalf("login before verify: want 403, got %d (%+v)", resp.StatusCode, body.Error)
	}
	if body.Error == nil || body.Error.Code != "EMAIL_NOT_VERIFIED" {
		t.Fatalf("login before verify: want EMAIL_NOT_VERIFIED, got %+v", body.Error)
	}
}

func TestVerifyEmailConfirmErrors(t *testing.T) {
	app := newTestApp(t)
	doRequest(t, app, http.MethodPost, "/api/v1/auth/register",
		`{"name":"Budi Santoso","email":"budi@example.com","password":"bisa-test-password","role":"owner","business_name":"Warung Bakso Berkah","approval_pin":"1234"}`)
	if err := testVerifications.Create(t.Context(), "budi@example.com", "token-expired", time.Now().Add(-time.Minute)); err != nil {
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
			resp, body := doRequest(t, app, http.MethodPost, "/api/v1/auth/verify-email/confirm", tc.body)
			if resp.StatusCode != tc.status {
				t.Fatalf("want %d, got %d (%+v)", tc.status, resp.StatusCode, body.Error)
			}
			if body.Error == nil || body.Error.Code != tc.code {
				t.Fatalf("want %s, got %+v", tc.code, body.Error)
			}
		})
	}
}

func TestResendVerificationEmail(t *testing.T) {
	app := newTestApp(t)
	doRequest(t, app, http.MethodPost, "/api/v1/auth/register",
		`{"name":"Budi Santoso","email":"budi@example.com","password":"bisa-test-password","role":"owner","business_name":"Warung Bakso Berkah","approval_pin":"1234"}`)

	resp, body := doRequest(t, app, http.MethodPost, "/api/v1/auth/verify-email",
		`{"email":"tidak-ada@example.com"}`)
	if resp.StatusCode != fiber.StatusOK {
		t.Fatalf("resend unknown: want 200, got %d (%+v)", resp.StatusCode, body.Error)
	}
	var data struct {
		Sent bool `json:"sent"`
	}
	if err := json.Unmarshal(body.Data, &data); err != nil || !data.Sent {
		t.Fatalf("resend unknown: want sent=true, got %+v (err=%v)", data, err)
	}

	resp, body = doRequest(t, app, http.MethodPost, "/api/v1/auth/verify-email",
		`{"email":"bukan-email"}`)
	if resp.StatusCode != fiber.StatusUnprocessableEntity {
		t.Fatalf("resend invalid email: want 422, got %d (%+v)", resp.StatusCode, body.Error)
	}

	// Akun pending tanpa SMTP: kirim ulang gagal karena email tidak bisa dikirim.
	resp, body = doRequest(t, app, http.MethodPost, "/api/v1/auth/verify-email",
		`{"email":"`+strings.ToUpper("budi@example.com")+`"}`)
	if resp.StatusCode != fiber.StatusBadGateway {
		t.Fatalf("resend pending without smtp: want 502, got %d (%+v)", resp.StatusCode, body.Error)
	}
	if body.Error == nil || body.Error.Code != "EMAIL_FAILED" {
		t.Fatalf("resend pending without smtp: want EMAIL_FAILED, got %+v", body.Error)
	}
	if token := testVerifications.LastTokenFor("budi@example.com"); token == "" {
		t.Fatal("resend: want stored verification token")
	}
}
