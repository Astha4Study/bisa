package handler

import (
	"errors"

	"github.com/gofiber/fiber/v2"

	"bisa/internal/middleware"
	"bisa/internal/service"
	"bisa/pkg/response"
)

// OverviewHandler serves the tenant-scoped Overview & Usage summary shared by
// the web dashboard and desktop GUI.
type OverviewHandler struct {
	svc *service.OverviewService
}

func NewOverviewHandler(svc *service.OverviewService) *OverviewHandler {
	return &OverviewHandler{svc: svc}
}

func (h *OverviewHandler) Get(c *fiber.Ctx) error {
	principal, ok := middleware.Principal(c)
	if !ok {
		return response.Fail(c, fiber.StatusUnauthorized, "UNAUTHENTICATED", "authentication is required")
	}
	if !principal.HasPermission("workspace.manage") {
		return response.Fail(c, fiber.StatusForbidden, "FORBIDDEN", "your role does not allow this action")
	}
	data, err := h.svc.Build(c.UserContext(), principal.Store.ID, c.Query("range"))
	if errors.Is(err, service.ErrOverviewInvalidRange) {
		return response.Fail(c, fiber.StatusBadRequest, "INVALID_RANGE", "range must be 7d, 30d, or month")
	}
	if err != nil {
		return err
	}
	return response.OK(c, data)
}
