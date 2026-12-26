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
	Name    string `json:"name" validate:"required,min=2,max=255"`
	Type    string `json:"type" validate:"required,max=100"`
	Address string `json:"address" validate:"omitempty,max=500"`
}

// Update changes the authenticated store's profile (name, type, optional address).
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

	store, err := h.service.UpdateProfile(c.UserContext(), principal.Store.ID, req.Name, req.Type, req.Address)
	if err != nil {
		if errors.Is(err, service.ErrStoreNameRequired) {
			return response.Fail(c, fiber.StatusUnprocessableEntity, "VALIDATION_ERROR", "Nama usaha wajib diisi.")
		}
		if errors.Is(err, service.ErrStoreTypeRequired) {
			return response.Fail(c, fiber.StatusUnprocessableEntity, "VALIDATION_ERROR", "Jenis usaha wajib diisi.")
		}
		if errors.Is(err, service.ErrStoreTypeTooLong) {
			return response.Fail(c, fiber.StatusUnprocessableEntity, "VALIDATION_ERROR", "Jenis usaha maksimal 100 karakter.")
		}
		if errors.Is(err, service.ErrStoreAddressTooLong) {
			return response.Fail(c, fiber.StatusUnprocessableEntity, "VALIDATION_ERROR", "Alamat maksimal 500 karakter.")
		}
		return err
	}
	return response.OK(c, store)
}
