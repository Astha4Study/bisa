package handler

import (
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

//go:embed email_templates/email_verification.html
var verificationEmailTemplate string

func renderVerificationEmail(email, link string) string {
	rendered := strings.ReplaceAll(verificationEmailTemplate, "{{EMAIL}}", html.EscapeString(email))
	return strings.ReplaceAll(rendered, "{{VERIFY_LINK}}", html.EscapeString(link))
}

// EmailVerificationHandler resends and confirms email verification links.
type EmailVerificationHandler struct {
	service     service.AuthService
	validator   *validator.Validator
	frontendURL string
	mailer      mailer
}

func NewEmailVerificationHandler(svc service.AuthService, v *validator.Validator, frontendURL string, smtpCfg MailerConfig) *EmailVerificationHandler {
	return &EmailVerificationHandler{
		service:     svc,
		validator:   v,
		frontendURL: strings.TrimRight(frontendURL, "/"),
		mailer:      newMailer(smtpCfg),
	}
}

type verifyEmailRequest struct {
	Email string `json:"email" validate:"required,email,max=254"`
}

type verifyEmailConfirmRequest struct {
	Token string `json:"token" validate:"omitempty,max=256"`
}

// Request resends the verification link. The response never reveals whether
// the email has a pending account.
func (h *EmailVerificationHandler) Request(c *fiber.Ctx) error {
	var req verifyEmailRequest
	if err := c.BodyParser(&req); err != nil {
		return response.Fail(c, fiber.StatusBadRequest, "INVALID_REQUEST", "invalid request body")
	}
	if details := h.validator.Struct(req); len(details) > 0 {
		return response.Fail(c, fiber.StatusUnprocessableEntity, "VALIDATION_ERROR", "validation failed", details...)
	}

	email := strings.ToLower(strings.TrimSpace(req.Email))
	token, found, err := h.service.RequestEmailVerification(c.UserContext(), email)
	if err != nil {
		return err
	}
	if !found {
		return response.OK(c, fiber.Map{"sent": true})
	}

	link := h.frontendURL + "/verify-email/verify?token=" + url.QueryEscape(token)
	if err := h.mailer.send(email, "Verifikasi email BISA", renderVerificationEmail(email, link)); err != nil {
		return response.Fail(c, fiber.StatusBadGateway, "EMAIL_FAILED", "Gagal mengirim email verifikasi: "+err.Error())
	}
	return response.OK(c, fiber.Map{"sent": true})
}

// Confirm consumes the token from the email link, activates the account, and
// returns a session.
func (h *EmailVerificationHandler) Confirm(c *fiber.Ctx) error {
	var req verifyEmailConfirmRequest
	if err := c.BodyParser(&req); err != nil {
		return response.Fail(c, fiber.StatusBadRequest, "INVALID_REQUEST", "invalid request body")
	}
	if details := h.validator.Struct(req); len(details) > 0 {
		return response.Fail(c, fiber.StatusUnprocessableEntity, "VALIDATION_ERROR", "validation failed", details...)
	}

	result, err := h.service.VerifyEmail(c.UserContext(), req.Token, c.Get(fiber.HeaderUserAgent), c.IP())
	if err != nil {
		switch {
		case errors.Is(err, service.ErrVerificationExpired):
			return response.Fail(c, fiber.StatusUnauthorized, "TOKEN_EXPIRED", "Tautan verifikasi sudah kedaluwarsa. Minta tautan baru.")
		case errors.Is(err, service.ErrVerificationUsed):
			return response.Fail(c, fiber.StatusUnauthorized, "TOKEN_ALREADY_USED", "Tautan verifikasi sudah pernah dipakai.")
		case errors.Is(err, service.ErrInvalidToken):
			return response.Fail(c, fiber.StatusUnauthorized, "TOKEN_INVALID", "Tautan verifikasi tidak valid atau rusak.")
		}
		return err
	}
	return response.OK(c, result)
}
