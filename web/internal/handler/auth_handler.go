package handler

import (
	"errors"

	"github.com/gofiber/fiber/v2"

	"bisa/internal/middleware"
	"bisa/internal/repository"
	"bisa/internal/service"
	"bisa/pkg/response"
	"bisa/pkg/validator"
)

// AuthHandler exposes registration, login, session and profile endpoints.
type AuthHandler struct {
	service   service.AuthService
	validator *validator.Validator
}

func NewAuthHandler(svc service.AuthService, v *validator.Validator) *AuthHandler {
	return &AuthHandler{service: svc, validator: v}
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
	return response.OK(c, fiber.Map{
		"user":  principal.User,
		"store": principal.Store,
		"role":  principal.Role,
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

func handleAuthError(c *fiber.Ctx, err error) error {
	switch {
	case errors.Is(err, service.ErrEmailTaken):
		return response.Fail(c, fiber.StatusConflict, "EMAIL_TAKEN", "email is already registered for this store")
	case errors.Is(err, service.ErrInvalidRole):
		return response.Fail(c, fiber.StatusUnprocessableEntity, "INVALID_ROLE", "role must be one of: owner, staff")
	case errors.Is(err, service.ErrInvalidPIN):
		return response.Fail(c, fiber.StatusUnprocessableEntity, "INVALID_PIN", "approval pin must contain 4 to 6 digits")
	case errors.Is(err, service.ErrInviteCodeNeeded):
		return response.Fail(c, fiber.StatusUnprocessableEntity, "INVITE_CODE_REQUIRED", "staff registration requires an invite code")
	case errors.Is(err, service.ErrInviteCodeInvalid):
		return response.Fail(c, fiber.StatusUnauthorized, "INVITE_CODE_INVALID", "invite code is invalid, expired, or already used")
	case errors.Is(err, service.ErrInvalidCredentials):
		return response.Fail(c, fiber.StatusUnauthorized, "INVALID_CREDENTIALS", "email or password is incorrect")
	case errors.Is(err, service.ErrStoreRequired):
		return response.Fail(c, fiber.StatusConflict, "STORE_REQUIRED", "email is used in more than one workspace; specify store_slug")
	case errors.Is(err, service.ErrInvalidPassword):
		return response.Fail(c, fiber.StatusUnprocessableEntity, "VALIDATION_ERROR", "password must contain between 8 and 72 bytes")
	case errors.Is(err, repository.ErrStoreNotFound):
		return response.Fail(c, fiber.StatusUnauthorized, "INVITE_CODE_INVALID", "invite code points to a workspace that no longer exists")
	default:
		return err
	}
}
