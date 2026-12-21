package handler

import (
	"time"

	"github.com/gofiber/fiber/v2"

	"bisa/pkg/response"
)

// HealthHandler exposes liveness and readiness probes.
type HealthHandler struct{}

// NewHealthHandler creates a health handler.
func NewHealthHandler() *HealthHandler {
	return &HealthHandler{}
}

// Liveness reports that the process is running.
func (h *HealthHandler) Liveness(c *fiber.Ctx) error {
	return response.OK(c, fiber.Map{
		"status":    "ok",
		"timestamp": time.Now().UTC(),
	})
}

// Readiness reports that the server can serve traffic. Extend this with
// database/cache pings when real dependencies are added.
func (h *HealthHandler) Readiness(c *fiber.Ctx) error {
	return response.OK(c, fiber.Map{
		"status": "ready",
	})
}
