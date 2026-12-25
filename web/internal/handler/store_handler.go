package handler

import (
	"errors"

	"github.com/gofiber/fiber/v2"

	"bisa/internal/middleware"
	"bisa/internal/service"
	"bisa/pkg/response"
	"bisa/pkg/validator"
)

type StoreHandler struct {
	service   service.StoreService
	validator *validator.Validator
}

func NewStoreHandler(svc service.StoreService, v *validator.Validator) *StoreHandler {
	return &StoreHandler{service: svc, validator: v}
}

type updateStoreRequest struct {
	Name string `json:"name" validate:"required,min=2,max=255"`
}

// Update changes the authenticated store's profile (currently the name).
func (h *StoreHandler) Update(c *fiber.Ctx) error {
	principal, ok := middleware.Principal(c)
	if !ok {
		return response.Fail(c, fiber.StatusUnauthorized, "UNAUTHENTICATED", "authentication is required")
	}

	var req updateStoreRequest
	if err := c.BodyParser(&req); err != nil {
		return response.Fail(c, fiber.StatusBadRequest, "INVALID_REQUEST", "invalid request body")
	}
	if details := h.validator.Struct(req); len(details) > 0 {
		return response.Fail(c, fiber.StatusUnprocessableEntity, "VALIDATION_ERROR", "validation failed", details...)
	}

	store, err := h.service.UpdateName(c.UserContext(), principal.Store.ID, req.Name)
	if err != nil {
		if errors.Is(err, service.ErrStoreNameRequired) {
			return response.Fail(c, fiber.StatusUnprocessableEntity, "VALIDATION_ERROR", "store name is required")
		}
		return err
	}
	return response.OK(c, store)
}
