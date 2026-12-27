package handler

import (
	"bytes"
	"context"
	"crypto/rand"
	_ "embed"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"html"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"

	"github.com/gofiber/fiber/v2"

	"bisa/internal/middleware"
	"bisa/internal/model"
	"bisa/internal/repository"
	"bisa/pkg/response"
	"bisa/pkg/validator"
)

//go:embed email_templates/invitation.html
var invitationEmailTemplate string

func renderInvitationEmail(storeName, link string) string {
	storeName = strings.TrimSpace(storeName)
	if storeName == "" {
		storeName = "Usaha Anda"
	}
	rendered := strings.ReplaceAll(invitationEmailTemplate, "{{STORE_NAME}}", html.EscapeString(storeName))
	return strings.ReplaceAll(rendered, "{{INVITE_LINK}}", html.EscapeString(link))
}

// InvitationHandler creates and lists staff invitations for the owner.
type InvitationHandler struct {
	invites      repository.InviteRepository
	users        repository.UserRepository
	validator    *validator.Validator
	frontendURL  string
	resendAPIKey string
	resendFrom   string
	httpClient   *http.Client
}

func NewInvitationHandler(invites repository.InviteRepository, users repository.UserRepository, v *validator.Validator, frontendURL, resendAPIKey, resendFrom string) *InvitationHandler {
	return &InvitationHandler{
		invites:      invites,
		users:        users,
		validator:    v,
		frontendURL:  strings.TrimRight(frontendURL, "/"),
		resendAPIKey: strings.TrimSpace(resendAPIKey),
		resendFrom:   strings.TrimSpace(resendFrom),
		httpClient:   &http.Client{Timeout: 10 * time.Second},
	}
}

type createInvitationRequest struct {
	Email       string   `json:"email" validate:"required,email,max=254"`
	Permissions []string `json:"permissions"`
}

var allowedInvitePermissions = map[string]bool{
	"stok":      true,
	"transaksi": true,
	"tagihan":   true,
}

type invitationResponse struct {
	ID          string    `json:"id"`
	Email       string    `json:"email"`
	Permissions []string  `json:"permissions"`
	ExpiresAt   time.Time `json:"expires_at"`
	Link        string    `json:"link,omitempty"`
	EmailSent   bool      `json:"email_sent"`
	EmailError  string    `json:"email_error,omitempty"`
}

func (h *InvitationHandler) Create(c *fiber.Ctx) error {
	principal, ok := middleware.Principal(c)
	if !ok {
		return response.Fail(c, fiber.StatusUnauthorized, "UNAUTHENTICATED", "authentication is required")
	}

	var req createInvitationRequest
	if err := c.BodyParser(&req); err != nil {
		return response.Fail(c, fiber.StatusBadRequest, "INVALID_REQUEST", "invalid request body")
	}
	if details := h.validator.Struct(req); len(details) > 0 {
		return response.Fail(c, fiber.StatusUnprocessableEntity, "VALIDATION_ERROR", "validation failed", details...)
	}

	permissions := make([]string, 0, len(req.Permissions))
	seen := make(map[string]bool)
	for _, raw := range req.Permissions {
		perm := strings.ToLower(strings.TrimSpace(raw))
		if !allowedInvitePermissions[perm] {
			return response.Fail(c, fiber.StatusUnprocessableEntity, "INVALID_PERMISSION", "permission must be one of: stok, transaksi, tagihan")
		}
		if !seen[perm] {
			seen[perm] = true
			permissions = append(permissions, perm)
		}
	}

	email := strings.ToLower(strings.TrimSpace(req.Email))
	registered, err := h.users.FindByEmailGlobal(c.UserContext(), email)
	if err != nil {
		return err
	}
	if len(registered) > 0 {
		return response.Fail(c, fiber.StatusConflict, "EMAIL_TAKEN", "Email ini sudah terdaftar. Gunakan email lain untuk bergabung, atau masuk dengan akun yang ada.")
	}

	buf := make([]byte, 32)
	if _, err := rand.Read(buf); err != nil {
		return err
	}
	token := base64.RawURLEncoding.EncodeToString(buf)

	invite, err := h.invites.Create(c.UserContext(), model.StoreInvite{
		StoreID:     principal.Store.ID,
		CreatedBy:   principal.User.ID,
		Email:       email,
		Permissions: permissions,
		ExpiresAt:   time.Now().UTC().Add(24 * time.Hour),
		MaxUses:     1,
	}, token)
	if err != nil {
		return err
	}

	link := h.frontendURL + "/register?invite=" + url.QueryEscape(token) + "&email=" + url.QueryEscape(invite.Email)
	result := invitationResponse{
		ID:          invite.ID,
		Email:       invite.Email,
		Permissions: invite.Permissions,
		ExpiresAt:   invite.ExpiresAt,
		Link:        link,
	}
	if err := h.sendInvitationEmail(c.UserContext(), invite.Email, link, principal.Store.Name); err != nil {
		result.EmailError = err.Error()
	} else {
		result.EmailSent = true
	}
	return response.Created(c, result)
}

func (h *InvitationHandler) sendInvitationEmail(ctx context.Context, to, link, storeName string) error {
	if h.resendAPIKey == "" {
		return errors.New("RESEND_API_KEY belum diatur di server")
	}
	storeName = strings.TrimSpace(storeName)
	if storeName == "" {
		storeName = "Usaha Anda"
	}
	from := h.resendFrom
	if from == "" {
		from = "BISA <onboarding@resend.dev>"
	}

	payload := map[string]any{
		"from":    from,
		"to":      []string{to},
		"subject": "Undangan bergabung dengan " + storeName,
		"html":    renderInvitationEmail(storeName, link),
	}
	body, err := json.Marshal(payload)
	if err != nil {
		return err
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, "https://api.resend.com/emails", bytes.NewReader(body))
	if err != nil {
		return err
	}
	req.Header.Set("Authorization", "Bearer "+h.resendAPIKey)
	req.Header.Set("Content-Type", "application/json")

	resp, err := h.httpClient.Do(req)
	if err != nil {
		return fmt.Errorf("gagal menghubungi Resend: %w", err)
	}
	defer resp.Body.Close()

	respBody, _ := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		var parsed struct {
			Message string `json:"message"`
		}
		_ = json.Unmarshal(respBody, &parsed)
		if parsed.Message != "" {
			return fmt.Errorf("Resend: %s", parsed.Message)
		}
		return fmt.Errorf("Resend mengembalikan status %d", resp.StatusCode)
	}
	return nil
}

// Preview renders the email template with sample data for the current store.
func (h *InvitationHandler) Preview(c *fiber.Ctx) error {
	principal, ok := middleware.Principal(c)
	if !ok {
		return response.Fail(c, fiber.StatusUnauthorized, "UNAUTHENTICATED", "authentication is required")
	}
	storeName := principal.Store.Name
	link := h.frontendURL + "/register?invite=contoh-token&email=staf@email.com"
	c.Set(fiber.HeaderContentType, fiber.MIMETextHTMLCharsetUTF8)
	return c.SendString(renderInvitationEmail(storeName, link))
}

func (h *InvitationHandler) List(c *fiber.Ctx) error {
	principal, ok := middleware.Principal(c)
	if !ok {
		return response.Fail(c, fiber.StatusUnauthorized, "UNAUTHENTICATED", "authentication is required")
	}
	invites, err := h.invites.List(c.UserContext(), principal.Store.ID)
	if err != nil {
		return err
	}
	items := make([]invitationResponse, 0, len(invites))
	for _, invite := range invites {
		items = append(items, invitationResponse{
			ID:          invite.ID,
			Email:       invite.Email,
			Permissions: invite.Permissions,
			ExpiresAt:   invite.ExpiresAt,
		})
	}
	return response.OK(c, items)
}
