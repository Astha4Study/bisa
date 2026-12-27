package handler

import (
	"errors"

	"github.com/gofiber/fiber/v2"

	"bisa/internal/middleware"
	"bisa/internal/model"
	"bisa/internal/repository"
	"bisa/internal/service"
	"bisa/pkg/response"
	"bisa/pkg/validator"
)

// DeviceHandler exposes the signed-in devices (sessions) of the current user.
type DeviceHandler struct {
	service   service.AuthService
	validator *validator.Validator
}

func NewDeviceHandler(svc service.AuthService, v *validator.Validator) *DeviceHandler {
	return &DeviceHandler{service: svc, validator: v}
}

type deviceRequest struct {
	Name string `json:"name" validate:"required,min=1,max=120"`
	Type string `json:"type" validate:"omitempty,oneof=desktop web"`
}

type deviceResponse struct {
	model.Session
	Current bool `json:"current"`
}

// List returns active sessions for the current user.
func (h *DeviceHandler) List(c *fiber.Ctx) error {
	principal, ok := middleware.Principal(c)
	if !ok {
		return response.Fail(c, fiber.StatusUnauthorized, "UNAUTHENTICATED", "authentication is required")
	}
	sessions, err := h.service.ListDevices(c.UserContext(), principal)
	if err != nil {
		return err
	}
	out := make([]deviceResponse, 0, len(sessions))
	for _, s := range sessions {
		out = append(out, deviceResponse{Session: s, Current: s.ID == principal.SessionID})
	}
	return response.OK(c, out)
}

// Register marks the current session with a human-readable device name/type.
func (h *DeviceHandler) Register(c *fiber.Ctx) error {
	principal, ok := middleware.Principal(c)
	if !ok {
		return response.Fail(c, fiber.StatusUnauthorized, "UNAUTHENTICATED", "authentication is required")
	}
	var req deviceRequest
	if err := c.BodyParser(&req); err != nil {
		return response.Fail(c, fiber.StatusBadRequest, "INVALID_REQUEST", "invalid request body")
	}
	if details := h.validator.Struct(req); len(details) > 0 {
		return response.Fail(c, fiber.StatusUnprocessableEntity, "VALIDATION_ERROR", "validation failed", details...)
	}
	kind := req.Type
	if kind == "" {
		kind = "desktop"
	}
	if err := h.service.RegisterDevice(c.UserContext(), principal.SessionID, req.Name, kind); err != nil {
		if errors.Is(err, repository.ErrSessionNotFound) {
			return response.Fail(c, fiber.StatusNotFound, "DEVICE_NOT_FOUND", "session not found")
		}
		return err
	}
	return c.SendStatus(fiber.StatusNoContent)
}

// Revoke signs out another signed-in device.
func (h *DeviceHandler) Revoke(c *fiber.Ctx) error {
	principal, ok := middleware.Principal(c)
	if !ok {
		return response.Fail(c, fiber.StatusUnauthorized, "UNAUTHENTICATED", "authentication is required")
	}
	if err := h.service.RevokeDevice(c.UserContext(), principal, c.Params("id")); err != nil {
		if errors.Is(err, repository.ErrSessionNotFound) {
			return response.Fail(c, fiber.StatusNotFound, "DEVICE_NOT_FOUND", "device not found")
		}
		return err
	}
	return c.SendStatus(fiber.StatusNoContent)
}
