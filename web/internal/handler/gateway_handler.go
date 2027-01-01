package handler

import (
	"errors"
	"strings"

	"github.com/gofiber/fiber/v2"

	"bisa/internal/middleware"
	"bisa/internal/model"
	"bisa/internal/repository"
	"bisa/internal/service"
	"bisa/pkg/response"
)

type GatewayHandler struct {
	svc *service.GatewayService
}

func NewGatewayHandler(svc *service.GatewayService) *GatewayHandler {
	return &GatewayHandler{svc: svc}
}

func requireSuperadmin(c *fiber.Ctx) bool {
	principal, ok := middleware.Principal(c)
	if !ok {
		_ = response.Fail(c, fiber.StatusUnauthorized, "UNAUTHENTICATED", "authentication is required")
		return false
	}
	if principal.Role.Name != "superadmin" {
		_ = response.Fail(c, fiber.StatusForbidden, "FORBIDDEN", "superadmin role is required")
		return false
	}
	return true
}

func maskProvider(p model.AIProvider) model.AIProvider {
	key := strings.TrimSpace(p.APIKey)
	runes := []rune(key)
	switch {
	case len(runes) == 0:
		p.APIKey = ""
	case len(runes) <= 8:
		p.APIKey = "••••••••"
	default:
		p.APIKey = string(runes[:4]) + "••••" + string(runes[len(runes)-4:])
	}
	return p
}

func (h *GatewayHandler) ListProviders(c *fiber.Ctx) error {
	if !requireSuperadmin(c) {
		return nil
	}
	list, err := h.svc.ListProviders(c.UserContext())
	if err != nil {
		return err
	}
	for i := range list {
		list[i] = maskProvider(list[i])
	}
	return response.OK(c, list)
}

func (h *GatewayHandler) SaveProvider(c *fiber.Ctx) error {
	if !requireSuperadmin(c) {
		return nil
	}
	var input service.ProviderInput
	if err := c.BodyParser(&input); err != nil {
		return response.Fail(c, fiber.StatusBadRequest, "INVALID_BODY", "invalid request body")
	}
	saved, err := h.svc.SaveProvider(c.UserContext(), input)
	if errors.Is(err, service.ErrGatewayInvalid) {
		return response.Fail(c, fiber.StatusUnprocessableEntity, "VALIDATION_ERROR", "provider data is invalid")
	}
	if errors.Is(err, repository.ErrGatewayNotFound) {
		return response.Fail(c, fiber.StatusNotFound, "PROVIDER_NOT_FOUND", "provider not found")
	}
	if err != nil {
		return err
	}
	return response.OK(c, maskProvider(saved))
}

func (h *GatewayHandler) DeleteProvider(c *fiber.Ctx) error {
	if !requireSuperadmin(c) {
		return nil
	}
	err := h.svc.DeleteProvider(c.UserContext(), c.Params("id"))
	if errors.Is(err, repository.ErrGatewayNotFound) {
		return response.Fail(c, fiber.StatusNotFound, "PROVIDER_NOT_FOUND", "provider not found")
	}
	if err != nil {
		return err
	}
	return c.SendStatus(fiber.StatusNoContent)
}

func (h *GatewayHandler) TestProvider(c *fiber.Ctx) error {
	if !requireSuperadmin(c) {
		return nil
	}
	tested, err := h.svc.TestProvider(c.UserContext(), c.Params("id"))
	if errors.Is(err, repository.ErrGatewayNotFound) {
		return response.Fail(c, fiber.StatusNotFound, "PROVIDER_NOT_FOUND", "provider not found")
	}
	if errors.Is(err, service.ErrProviderUnreachable) {
		return response.Fail(c, fiber.StatusBadGateway, "PROVIDER_UNREACHABLE", "provider endpoint is unreachable")
	}
	if err != nil {
		return err
	}
	return response.OK(c, maskProvider(tested))
}

func (h *GatewayHandler) ListPricing(c *fiber.Ctx) error {
	if !requireSuperadmin(c) {
		return nil
	}
	list, err := h.svc.ListPricing(c.UserContext())
	if err != nil {
		return err
	}
	return response.OK(c, list)
}

func (h *GatewayHandler) SavePricing(c *fiber.Ctx) error {
	if !requireSuperadmin(c) {
		return nil
	}
	var body struct {
		Rows []service.PricingInput `json:"rows"`
	}
	if err := c.BodyParser(&body); err != nil {
		return response.Fail(c, fiber.StatusBadRequest, "INVALID_BODY", "invalid request body")
	}
	saved, err := h.svc.SavePricing(c.UserContext(), body.Rows)
	if errors.Is(err, service.ErrGatewayInvalid) {
		return response.Fail(c, fiber.StatusUnprocessableEntity, "VALIDATION_ERROR", "pricing data is invalid")
	}
	if err != nil {
		return err
	}
	return response.OK(c, saved)
}

func (h *GatewayHandler) ListLogs(c *fiber.Ctx) error {
	if !requireSuperadmin(c) {
		return nil
	}
	rows, err := h.svc.ListLogs(c.UserContext(), c.Query("status"))
	if err != nil {
		return err
	}
	return response.OK(c, rows)
}

func (h *GatewayHandler) Telemetry(c *fiber.Ctx) error {
	if !requireSuperadmin(c) {
		return nil
	}
	data, err := h.svc.Telemetry(c.UserContext())
	if err != nil {
		return err
	}
	return response.OK(c, data)
}
