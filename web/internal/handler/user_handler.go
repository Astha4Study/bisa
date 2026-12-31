package handler

import (
	"errors"

	"github.com/gofiber/fiber/v2"

	"bisa/internal/middleware"
	"bisa/internal/service"
	"bisa/pkg/response"
	"bisa/pkg/validator"
)

type UserHandler struct {
	service   service.UserService
	validator *validator.Validator
	storeID   string
}

// NewUserHandler receives the fallback store used only when the request is not
// authenticated. It must never come from a request body.
func NewUserHandler(svc service.UserService, v *validator.Validator, storeID string) *UserHandler {
	return &UserHandler{service: svc, validator: v, storeID: storeID}
}

// storeIDFor resolves the store from the authenticated principal, falling
// back to the development store for unauthenticated local calls.
func (h *UserHandler) storeIDFor(c *fiber.Ctx) string {
	if principal, ok := middleware.Principal(c); ok && principal.Store.ID != "" {
		return principal.Store.ID
	}
	return h.storeID
}

type createUserRequest struct {
	Name     string `json:"name" validate:"required,min=2,max=100"`
	Email    string `json:"email" validate:"required,email,max=254"`
	Password string `json:"password" validate:"required,min=8,max=72"`
}

type updateUserRequest struct {
	Name     string `json:"name" validate:"required,min=2,max=100"`
	Email    string `json:"email" validate:"required,email,max=254"`
	Password string `json:"password" validate:"omitempty,min=8,max=72"`
	Avatar   string `json:"avatar" validate:"omitempty,max=100"`
}

func (h *UserHandler) List(c *fiber.Ctx) error {
	users, err := h.service.List(c.UserContext(), h.storeIDFor(c))
	if err != nil {
		return handleServiceError(c, err)
	}
	return response.OKWithMeta(c, users, fiber.Map{"total": len(users)})
}

// ListMembers returns a read-only anggota summary for every authenticated
// role (staff included) so staf can see who the pemilik is.
func (h *UserHandler) ListMembers(c *fiber.Ctx) error {
	principal, ok := middleware.Principal(c)
	if !ok {
		return response.Fail(c, fiber.StatusUnauthorized, "UNAUTHENTICATED", "authentication is required")
	}
	members, err := h.service.ListMembers(c.UserContext(), h.storeIDFor(c), principal.User.ID)
	if err != nil {
		return handleServiceError(c, err)
	}
	return response.OKWithMeta(c, members, fiber.Map{"total": len(members)})
}

func (h *UserHandler) Get(c *fiber.Ctx) error {
	user, err := h.service.Get(c.UserContext(), h.storeIDFor(c), c.Params("id"))
	if err != nil {
		return handleServiceError(c, err)
	}
	return response.OK(c, user)
}

func (h *UserHandler) Create(c *fiber.Ctx) error {
	var req createUserRequest
	if err := c.BodyParser(&req); err != nil {
		return response.Fail(c, fiber.StatusBadRequest, "INVALID_REQUEST", "invalid request body")
	}
	if details := h.validator.Struct(req); len(details) > 0 {
		return response.Fail(c, fiber.StatusUnprocessableEntity, "VALIDATION_ERROR", "validation failed", details...)
	}

	user, err := h.service.Create(c.UserContext(), h.storeIDFor(c), service.CreateUserInput{
		Name:     req.Name,
		Email:    req.Email,
		Password: req.Password,
	})
	if err != nil {
		return handleServiceError(c, err)
	}
	return response.Created(c, user)
}

func (h *UserHandler) Update(c *fiber.Ctx) error {
	var req updateUserRequest
	if err := c.BodyParser(&req); err != nil {
		return response.Fail(c, fiber.StatusBadRequest, "INVALID_REQUEST", "invalid request body")
	}
	if details := h.validator.Struct(req); len(details) > 0 {
		return response.Fail(c, fiber.StatusUnprocessableEntity, "VALIDATION_ERROR", "validation failed", details...)
	}

	user, err := h.service.Update(c.UserContext(), h.storeIDFor(c), c.Params("id"), service.UpdateUserInput{
		Name:     req.Name,
		Email:    req.Email,
		Password: req.Password,
		Avatar:   req.Avatar,
	})
	if err != nil {
		return handleServiceError(c, err)
	}
	return response.OK(c, user)
}

func (h *UserHandler) Delete(c *fiber.Ctx) error {
	if err := h.service.Delete(c.UserContext(), h.storeIDFor(c), c.Params("id")); err != nil {
		return handleServiceError(c, err)
	}
	return c.SendStatus(fiber.StatusNoContent)
}

func handleServiceError(c *fiber.Ctx, err error) error {
	switch {
	case errors.Is(err, service.ErrUserNotFound):
		return response.Fail(c, fiber.StatusNotFound, "USER_NOT_FOUND", "user not found")
	case errors.Is(err, service.ErrEmailTaken):
		return response.Fail(c, fiber.StatusConflict, "EMAIL_TAKEN", "email is already registered for this store")
	case errors.Is(err, service.ErrInvalidPassword):
		return response.Fail(c, fiber.StatusUnprocessableEntity, "VALIDATION_ERROR", "password must contain between 8 and 72 bytes")
	case errors.Is(err, service.ErrInvalidAvatar):
		return response.Fail(c, fiber.StatusUnprocessableEntity, "VALIDATION_ERROR", "avatar tidak valid")
	default:
		return err
	}
}
