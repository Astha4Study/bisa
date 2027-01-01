package handler

import (
	"context"
	_ "embed"
	"errors"
	"html"
	"net/url"
	"strings"

	"github.com/gofiber/fiber/v2"

	"bisa/internal/service"
	"bisa/pkg/response"
	"bisa/pkg/validator"
)

//go:embed email_templates/magic_link.html
var magicLinkEmailTemplate string

func renderMagicLinkEmail(email, link string) string {
	rendered := strings.ReplaceAll(magicLinkEmailTemplate, "{{EMAIL}}", html.EscapeString(email))
	return strings.ReplaceAll(rendered, "{{MAGIC_LINK}}", html.EscapeString(link))
}

// MagicLinkHandler sends and verifies passwordless email login links.
type MagicLinkHandler struct {
	service     service.AuthService
	validator   *validator.Validator
	frontendURL string
	mailer      mailer
}

func NewMagicLinkHandler(svc service.AuthService, v *validator.Validator, frontendURL string, smtpCfg MailerConfig) *MagicLinkHandler {
	return &MagicLinkHandler{
		service:     svc,
		validator:   v,
		frontendURL: strings.TrimRight(frontendURL, "/"),
		mailer:      newMailer(smtpCfg),
	}
}

type magicLinkRequest struct {
	Email string `json:"email" validate:"required,email,max=254"`
}

type magicLinkVerifyRequest struct {
	Token string `json:"token" validate:"omitempty,max=256"`
}

// Request emails a single-use login link. The response never reveals whether
// the email is registered.
func (h *MagicLinkHandler) Request(c *fiber.Ctx) error {
	var req magicLinkRequest
	if err := c.BodyParser(&req); err != nil {
		return response.Fail(c, fiber.StatusBadRequest, "INVALID_REQUEST", "invalid request body")
	}
	if details := h.validator.Struct(req); len(details) > 0 {
		return response.Fail(c, fiber.StatusUnprocessableEntity, "VALIDATION_ERROR", "validation failed", details...)
	}

	email := strings.ToLower(strings.TrimSpace(req.Email))
	token, found, err := h.service.RequestMagicLink(c.UserContext(), email)
	if err != nil {
		return err
	}
	if !found {
		return response.OK(c, fiber.Map{"sent": true})
	}

	link := h.frontendURL + "/magic-link/verify?token=" + url.QueryEscape(token)
	if err := h.sendMagicLinkEmail(c.UserContext(), email, link); err != nil {
		return response.Fail(c, fiber.StatusBadGateway, "EMAIL_FAILED", "Gagal mengirim tautan masuk: "+err.Error())
	}
	return response.OK(c, fiber.Map{"sent": true})
}

func (h *MagicLinkHandler) sendMagicLinkEmail(ctx context.Context, to, link string) error {
	return h.mailer.send(to, "Tautan masuk BISA", renderMagicLinkEmail(to, link))
}

// Verify consumes the token from the email link and returns a session.
func (h *MagicLinkHandler) Verify(c *fiber.Ctx) error {
	var req magicLinkVerifyRequest
	if err := c.BodyParser(&req); err != nil {
		return response.Fail(c, fiber.StatusBadRequest, "INVALID_REQUEST", "invalid request body")
	}
	if details := h.validator.Struct(req); len(details) > 0 {
		return response.Fail(c, fiber.StatusUnprocessableEntity, "VALIDATION_ERROR", "validation failed", details...)
	}

	result, err := h.service.LoginWithMagicLink(c.UserContext(), req.Token, c.Get(fiber.HeaderUserAgent), c.IP())
	if err != nil {
		switch {
		case errors.Is(err, service.ErrMagicLinkExpired):
			return response.Fail(c, fiber.StatusUnauthorized, "TOKEN_EXPIRED", "Tautan sudah kedaluwarsa. Minta tautan baru untuk masuk.")
		case errors.Is(err, service.ErrMagicLinkUsed):
			return response.Fail(c, fiber.StatusUnauthorized, "TOKEN_ALREADY_USED", "Tautan sudah pernah dipakai. Minta tautan baru untuk masuk.")
		case errors.Is(err, service.ErrInvalidToken):
			return response.Fail(c, fiber.StatusUnauthorized, "TOKEN_INVALID", "Tautan tidak valid atau rusak. Minta tautan baru untuk masuk.")
		}
		return handleAuthError(c, err)
	}
	return response.OK(c, result)
}
