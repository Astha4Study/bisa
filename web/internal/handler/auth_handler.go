package handler

import (
	"crypto/rand"
	"encoding/base64"
	"errors"
	"net/url"
	"strings"
	"time"

	"github.com/gofiber/fiber/v2"

	"bisa/internal/middleware"
	"bisa/internal/repository"
	"bisa/internal/service"
	"bisa/pkg/response"
	"bisa/pkg/validator"
)

// GoogleOAuthOptions holds the values needed to start and finish the Google
// OAuth redirect flow.
type GoogleOAuthOptions struct {
	ClientID    string
	RedirectURL string
	FrontendURL string
}

// AuthHandler exposes registration, login, session and profile endpoints.
type AuthHandler struct {
	service   service.AuthService
	validator *validator.Validator
	google    GoogleOAuthOptions
	mailer    mailer
}

func NewAuthHandler(svc service.AuthService, v *validator.Validator, google GoogleOAuthOptions, smtpCfg MailerConfig) *AuthHandler {
	if google.FrontendURL == "" {
		google.FrontendURL = "http://localhost:3000"
	}
	return &AuthHandler{service: svc, validator: v, google: google, mailer: newMailer(smtpCfg)}
}

// GoogleLogin redirects the browser to Google's OAuth consent screen.
func (h *AuthHandler) GoogleLogin(c *fiber.Ctx) error {
	if h.google.ClientID == "" || h.google.RedirectURL == "" {
		return response.Fail(c, fiber.StatusServiceUnavailable, "GOOGLE_NOT_CONFIGURED", "google login is not configured")
	}

	buf := make([]byte, 24)
	if _, err := rand.Read(buf); err != nil {
		return err
	}
	state := base64.RawURLEncoding.EncodeToString(buf)
	c.Cookie(&fiber.Cookie{
		Name:     "google_oauth_state",
		Value:    state,
		Path:     "/",
		HTTPOnly: true,
		SameSite: "Lax",
		MaxAge:   600,
	})
	desktopValue := ""
	if c.Query("desktop") == "1" {
		desktopValue = "1"
	}
	c.Cookie(&fiber.Cookie{
		Name:     "google_oauth_desktop",
		Value:    desktopValue,
		Path:     "/",
		HTTPOnly: true,
		SameSite: "Lax",
		MaxAge:   600,
	})
	c.Cookie(&fiber.Cookie{
		Name:     "google_oauth_invite",
		Value:    strings.TrimSpace(c.Query("invite")),
		Path:     "/",
		HTTPOnly: true,
		SameSite: "Lax",
		MaxAge:   600,
	})

	query := url.Values{}
	query.Set("client_id", h.google.ClientID)
	query.Set("redirect_uri", h.google.RedirectURL)
	query.Set("response_type", "code")
	query.Set("scope", "openid email profile")
	query.Set("state", state)
	query.Set("prompt", "select_account")
	return c.Redirect("https://accounts.google.com/o/oauth2/v2/auth?"+query.Encode(), fiber.StatusFound)
}

// GoogleCallback exchanges the OAuth code, signs the user in, and redirects to
// the frontend with an opaque session token.
func (h *AuthHandler) GoogleCallback(c *fiber.Ctx) error {
	frontend := strings.TrimRight(h.google.FrontendURL, "/")
	fail := func(code string) error {
		return c.Redirect(frontend+"/login?error="+url.QueryEscape(code), fiber.StatusFound)
	}

	if c.Query("error") != "" {
		return fail("google_denied")
	}
	state := c.Query("state")
	cookieState := c.Cookies("google_oauth_state")
	if state == "" || cookieState == "" || state != cookieState {
		return fail("google_state_invalid")
	}
	c.Cookie(&fiber.Cookie{
		Name:     "google_oauth_state",
		Value:    "",
		Path:     "/",
		Expires:  time.Now().Add(-time.Hour),
		MaxAge:   -1,
		HTTPOnly: true,
		SameSite: "Lax",
	})
	desktop := c.Cookies("google_oauth_desktop") == "1"
	c.Cookie(&fiber.Cookie{
		Name:     "google_oauth_desktop",
		Value:    "",
		Path:     "/",
		Expires:  time.Now().Add(-time.Hour),
		MaxAge:   -1,
		HTTPOnly: true,
		SameSite: "Lax",
	})
	inviteCode := c.Cookies("google_oauth_invite")
	c.Cookie(&fiber.Cookie{
		Name:     "google_oauth_invite",
		Value:    "",
		Path:     "/",
		Expires:  time.Now().Add(-time.Hour),
		MaxAge:   -1,
		HTTPOnly: true,
		SameSite: "Lax",
	})

	code := c.Query("code")
	if code == "" {
		return fail("google_missing_code")
	}
	result, err := h.service.GoogleLogin(c.UserContext(), code, inviteCode)
	if err != nil {
		return fail(googleCallbackErrorCode(err))
	}
	redirect := frontend + "/google-callback?token=" + url.QueryEscape(result.Token)
	if desktop {
		redirect += "&desktop=1"
	}
	return c.Redirect(redirect, fiber.StatusFound)
}

type registerRequest struct {
	Name         string `json:"name" validate:"required,min=2,max=100"`
	Email        string `json:"email" validate:"required,email,max=254"`
	Password     string `json:"password" validate:"required,min=8,max=72"`
	Role         string `json:"role" validate:"omitempty,oneof=owner staff"`
	BusinessName string `json:"business_name" validate:"omitempty,max=255"`
	ApprovalPIN  string `json:"approval_pin" validate:"omitempty,len=4|len=5|len=6,numeric"`
	InviteCode   string `json:"invite_code" validate:"omitempty,max=128"`
}

type loginRequest struct {
	Email     string `json:"email" validate:"required,email,max=254"`
	Password  string `json:"password" validate:"required,min=8,max=72"`
	StoreSlug string `json:"store_slug" validate:"omitempty,max=100"`
}

func (h *AuthHandler) Register(c *fiber.Ctx) error {
	var req registerRequest
	if err := c.BodyParser(&req); err != nil {
		return response.Fail(c, fiber.StatusBadRequest, "INVALID_REQUEST", "invalid request body")
	}
	if details := h.validator.Struct(req); len(details) > 0 {
		return response.Fail(c, fiber.StatusUnprocessableEntity, "VALIDATION_ERROR", "validation failed", details...)
	}

	result, err := h.service.Register(c.UserContext(), service.RegisterInput{
		Name:         req.Name,
		Email:        req.Email,
		Password:     req.Password,
		Role:         req.Role,
		BusinessName: req.BusinessName,
		ApprovalPIN:  req.ApprovalPIN,
		InviteCode:   req.InviteCode,
		UserAgent:    c.Get(fiber.HeaderUserAgent),
		IPAddress:    c.IP(),
	})
	if err != nil {
		return handleAuthError(c, err)
	}
	if result.VerifyToken != "" {
		link := strings.TrimRight(h.google.FrontendURL, "/") + "/verify-email/verify?token=" + url.QueryEscape(result.VerifyToken)
		payload := fiber.Map{"sent": true, "email": result.User.Email}
		if err := h.mailer.send(result.User.Email, "Verifikasi email BISA", renderVerificationEmail(result.User.Email, link)); err != nil {
			// Akun sudah dibuat; kegagalan email dilaporkan tanpa membatalkan pendaftaran.
			payload["sent"] = false
			payload["email_error"] = err.Error()
		}
		return response.Created(c, payload)
	}
	return response.Created(c, result)
}

func (h *AuthHandler) Login(c *fiber.Ctx) error {
	var req loginRequest
	if err := c.BodyParser(&req); err != nil {
		return response.Fail(c, fiber.StatusBadRequest, "INVALID_REQUEST", "invalid request body")
	}
	if details := h.validator.Struct(req); len(details) > 0 {
		return response.Fail(c, fiber.StatusUnprocessableEntity, "VALIDATION_ERROR", "validation failed", details...)
	}

	result, err := h.service.Login(c.UserContext(), service.LoginInput{
		Email:     req.Email,
		Password:  req.Password,
		StoreSlug: req.StoreSlug,
		UserAgent: c.Get(fiber.HeaderUserAgent),
		IPAddress: c.IP(),
	})
	if err != nil {
		return handleAuthError(c, err)
	}
	return response.OK(c, result)
}

// Me returns the authenticated caller; it runs behind middleware.Auth.
func (h *AuthHandler) Me(c *fiber.Ctx) error {
	principal, ok := middleware.Principal(c)
	if !ok {
		return response.Fail(c, fiber.StatusUnauthorized, "UNAUTHENTICATED", "authentication is required")
	}
	joinStatus, err := h.service.JoinRequestStatus(c.UserContext(), principal.Store.ID, principal.User.ID)
	if err != nil {
		return err
	}
	return response.OK(c, fiber.Map{
		"user":        principal.User,
		"store":       principal.Store,
		"role":        principal.Role,
		"join_status": joinStatus,
	})
}

// Logout revokes the current session.
func (h *AuthHandler) Logout(c *fiber.Ctx) error {
	principal, ok := middleware.Principal(c)
	if !ok {
		return response.Fail(c, fiber.StatusUnauthorized, "UNAUTHENTICATED", "authentication is required")
	}
	if err := h.service.Logout(c.UserContext(), principal.SessionID); err != nil {
		return err
	}
	return c.SendStatus(fiber.StatusNoContent)
}

func googleCallbackErrorCode(err error) string {
	switch {
	case errors.Is(err, service.ErrEmailTaken):
		return "email_registered"
	case errors.Is(err, service.ErrInviteEmailMismatch):
		return "invite_email_mismatch"
	case errors.Is(err, service.ErrInviteCodeInvalid), errors.Is(err, service.ErrInviteCodeNeeded), errors.Is(err, repository.ErrStoreNotFound):
		return "invite_invalid"
	case errors.Is(err, service.ErrInvalidCredentials):
		return "account_inactive"
	default:
		return "google_failed"
	}
}

func handleAuthError(c *fiber.Ctx, err error) error {
	switch {
	case errors.Is(err, service.ErrEmailTaken):
		return response.Fail(c, fiber.StatusConflict, "EMAIL_TAKEN", "Email ini sudah terdaftar. Gunakan email lain untuk bergabung, atau masuk dengan akun yang ada.")
	case errors.Is(err, service.ErrInvalidRole):
		return response.Fail(c, fiber.StatusUnprocessableEntity, "INVALID_ROLE", "role must be one of: owner, staff")
	case errors.Is(err, service.ErrInvalidPIN):
		return response.Fail(c, fiber.StatusUnprocessableEntity, "INVALID_PIN", "approval pin must contain 4 to 6 digits")
	case errors.Is(err, service.ErrInviteCodeNeeded):
		return response.Fail(c, fiber.StatusUnprocessableEntity, "INVITE_CODE_REQUIRED", "Pendaftaran staf wajib memakai link undangan dari pemilik usaha.")
	case errors.Is(err, service.ErrInviteCodeInvalid):
		return response.Fail(c, fiber.StatusUnauthorized, "INVITE_CODE_INVALID", "Link undangan tidak valid atau sudah kedaluwarsa. Minta link baru dari pemilik usaha.")
	case errors.Is(err, service.ErrInviteEmailMismatch):
		return response.Fail(c, fiber.StatusUnprocessableEntity, "INVITE_EMAIL_MISMATCH", "Email tidak cocok dengan email yang diundang.")
	case errors.Is(err, service.ErrInvalidCredentials):
		return response.Fail(c, fiber.StatusUnauthorized, "INVALID_CREDENTIALS", "Email atau kata sandi salah.")
	case errors.Is(err, service.ErrEmailNotVerified):
		return response.Fail(c, fiber.StatusForbidden, "EMAIL_NOT_VERIFIED", "Email belum diverifikasi. Cek tautan verifikasi di kotak masuk Anda.")
	case errors.Is(err, service.ErrStoreRequired):
		return response.Fail(c, fiber.StatusConflict, "STORE_REQUIRED", "Email ini terdaftar di lebih dari satu usaha; tentukan usaha yang ingin dibuka.")
	case errors.Is(err, service.ErrInvalidPassword):
		return response.Fail(c, fiber.StatusUnprocessableEntity, "VALIDATION_ERROR", "password must contain between 8 and 72 bytes")
	case errors.Is(err, repository.ErrStoreNotFound):
		return response.Fail(c, fiber.StatusUnauthorized, "INVITE_CODE_INVALID", "Link undangan tidak valid atau usaha sudah tidak tersedia.")
	default:
		return err
	}
}
