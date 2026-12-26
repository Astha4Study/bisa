package handler

import (
	"crypto/rand"
	"encoding/base64"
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

// InvitationHandler creates and lists staff invitations for the owner.
type InvitationHandler struct {
	invites     repository.InviteRepository
	users       repository.UserRepository
	validator   *validator.Validator
	frontendURL string
}

func NewInvitationHandler(invites repository.InviteRepository, users repository.UserRepository, v *validator.Validator, frontendURL string) *InvitationHandler {
	return &InvitationHandler{
		invites:     invites,
		users:       users,
		validator:   v,
		frontendURL: strings.TrimRight(frontendURL, "/"),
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
	return response.Created(c, invitationResponse{
		ID:          invite.ID,
		Email:       invite.Email,
		Permissions: invite.Permissions,
		ExpiresAt:   invite.ExpiresAt,
		Link:        link,
	})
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
