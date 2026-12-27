package handler

import (
	"errors"
	"strings"

	"github.com/gofiber/fiber/v2"

	"bisa/internal/middleware"
	"bisa/internal/repository"
	"bisa/internal/service"
	"bisa/pkg/response"
)

type JoinRequestHandler struct {
	service service.AuthService
}

func NewJoinRequestHandler(svc service.AuthService) *JoinRequestHandler {
	return &JoinRequestHandler{service: svc}
}

func (h *JoinRequestHandler) Status(c *fiber.Ctx) error {
	principal, ok := middleware.Principal(c)
	if !ok {
		return response.Fail(c, fiber.StatusUnauthorized, "UNAUTHENTICATED", "authentication is required")
	}
	status, err := h.service.JoinRequestStatus(c.UserContext(), principal.Store.ID, principal.User.ID)
	if err != nil {
		return err
	}
	if status == "" {
		status = "none"
	}
	return response.OK(c, fiber.Map{"status": status})
}

func (h *JoinRequestHandler) ListPending(c *fiber.Ctx) error {
	principal, ok := middleware.Principal(c)
	if !ok {
		return response.Fail(c, fiber.StatusUnauthorized, "UNAUTHENTICATED", "authentication is required")
	}
	requests, err := h.service.ListJoinRequests(c.UserContext(), principal.Store.ID)
	if err != nil {
		return err
	}
	return response.OK(c, requests)
}

type joinRequestDecision struct {
	Note string `json:"note" validate:"omitempty,max=500"`
}

func (h *JoinRequestHandler) Approve(c *fiber.Ctx) error {
	return h.review(c, true)
}

func (h *JoinRequestHandler) Reject(c *fiber.Ctx) error {
	return h.review(c, false)
}

func (h *JoinRequestHandler) review(c *fiber.Ctx, approve bool) error {
	principal, ok := middleware.Principal(c)
	if !ok {
		return response.Fail(c, fiber.StatusUnauthorized, "UNAUTHENTICATED", "authentication is required")
	}

	var req joinRequestDecision
	if len(c.Body()) > 0 {
		if err := c.BodyParser(&req); err != nil {
			return response.Fail(c, fiber.StatusBadRequest, "INVALID_REQUEST", "invalid request body")
		}
	}
	if len(strings.TrimSpace(req.Note)) > 500 {
		return response.Fail(c, fiber.StatusUnprocessableEntity, "VALIDATION_ERROR", "decision note must be at most 500 characters")
	}

	request, found, err := h.service.ReviewJoinRequest(
		c.UserContext(), principal.Store.ID, c.Params("id"), principal.User.ID, approve, req.Note,
	)
	if errors.Is(err, repository.ErrJoinRequestDecided) {
		return response.Fail(c, fiber.StatusConflict, "JOIN_REQUEST_DECIDED", "join request has already been reviewed")
	}
	if err != nil {
		return err
	}
	if !found {
		return response.Fail(c, fiber.StatusNotFound, "JOIN_REQUEST_NOT_FOUND", "join request was not found")
	}
	return response.OK(c, request)
}
