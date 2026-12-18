package handler

import (
	"errors"

	"github.com/gofiber/fiber/v2"

	"bisa/internal/service"
	"bisa/pkg/response"
	"bisa/pkg/validator"
)

// UserHandler translates HTTP requests into service calls.
type UserHandler struct {
	service   service.UserService
	validator *validator.Validator
}

// NewUserHandler creates a user handler.
func NewUserHandler(svc service.UserService, v *validator.Validator) *UserHandler {
	return &UserHandler{service: svc, validator: v}
}

type createUserRequest struct {
	Name  string `json:"name" validate:"required,min=2,max=100"`
	Email string `json:"email" validate:"required,email,max=254"`
	Age   int    `json:"age" validate:"gte=0,lte=150"`
}

type updateUserRequest struct {
	Name  string `json:"name" validate:"required,min=2,max=100"`
	Email string `json:"email" validate:"required,email,max=254"`
	Age   int    `json:"age" validate:"gte=0,lte=150"`
}

// List returns every user.
func (h *UserHandler) List(c *fiber.Ctx) error {
	users, err := h.service.List(c.UserContext())
	if err != nil {
		return handleServiceError(c, err)
	}
	return response.OKWithMeta(c, users, fiber.Map{"total": len(users)})
}

// Get returns one user by id.
func (h *UserHandler) Get(c *fiber.Ctx) error {
	user, err := h.service.Get(c.UserContext(), c.Params("id"))
	if err != nil {
		return handleServiceError(c, err)
	}
	return response.OK(c, user)
}

// Create adds a new user.
func (h *UserHandler) Create(c *fiber.Ctx) error {
	var req createUserRequest
	if err := c.BodyParser(&req); err != nil {
		return response.Fail(c, fiber.StatusBadRequest, "INVALID_REQUEST", "invalid request body")
	}
	if details := h.validator.Struct(req); len(details) > 0 {
		return response.Fail(c, fiber.StatusUnprocessableEntity, "VALIDATION_ERROR", "validation failed", details...)
	}

	user, err := h.service.Create(c.UserContext(), service.CreateUserInput{
		Name:  req.Name,
		Email: req.Email,
		Age:   req.Age,
	})
	if err != nil {
		return handleServiceError(c, err)
	}
	return response.Created(c, user)
}

// Update replaces an existing user's profile.
func (h *UserHandler) Update(c *fiber.Ctx) error {
	var req updateUserRequest
	if err := c.BodyParser(&req); err != nil {
		return response.Fail(c, fiber.StatusBadRequest, "INVALID_REQUEST", "invalid request body")
	}
	if details := h.validator.Struct(req); len(details) > 0 {
		return response.Fail(c, fiber.StatusUnprocessableEntity, "VALIDATION_ERROR", "validation failed", details...)
	}

	user, err := h.service.Update(c.UserContext(), c.Params("id"), service.UpdateUserInput{
		Name:  req.Name,
		Email: req.Email,
		Age:   req.Age,
	})
	if err != nil {
		return handleServiceError(c, err)
	}
	return response.OK(c, user)
}

// Delete removes a user.
func (h *UserHandler) Delete(c *fiber.Ctx) error {
	if err := h.service.Delete(c.UserContext(), c.Params("id")); err != nil {
		return handleServiceError(c, err)
	}
	return c.SendStatus(fiber.StatusNoContent)
}

// handleServiceError maps known domain errors to HTTP responses. Unknown
// errors are returned as-is so the central ErrorHandler logs them and
// answers with a generic 500.
func handleServiceError(c *fiber.Ctx, err error) error {
	switch {
	case errors.Is(err, service.ErrUserNotFound):
		return response.Fail(c, fiber.StatusNotFound, "USER_NOT_FOUND", "user not found")
	case errors.Is(err, service.ErrEmailTaken):
		return response.Fail(c, fiber.StatusConflict, "EMAIL_TAKEN", "email is already registered")
	default:
		return err
	}
}
