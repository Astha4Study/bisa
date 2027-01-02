package handler

import (
	"errors"
	"strings"

	"github.com/gofiber/fiber/v2"

	"bisa/internal/middleware"
	"bisa/internal/repository"
	"bisa/pkg/response"
	"bisa/pkg/validator"
)

// ChatConversationHandler persists chat history per account for cross-device sync.
type ChatConversationHandler struct {
	repo      repository.ConversationRepository
	validator *validator.Validator
}

func NewChatConversationHandler(repo repository.ConversationRepository, v *validator.Validator) *ChatConversationHandler {
	return &ChatConversationHandler{repo: repo, validator: v}
}

type createConversationRequest struct {
	Title string `json:"title" validate:"required,max=255"`
}

type saveChatMessageRequest struct {
	Role     string `json:"role" validate:"required,oneof=user assistant"`
	Content  string `json:"content" validate:"required"`
	Metadata string `json:"metadata" validate:"max=20000"`
}

type saveChatFeedbackRequest struct {
	Content  string `json:"content" validate:"required"`
	Feedback string `json:"feedback"`
}

func (h *ChatConversationHandler) List(c *fiber.Ctx) error {
	principal, ok := middleware.Principal(c)
	if !ok {
		return response.Fail(c, fiber.StatusUnauthorized, "UNAUTHENTICATED", "authentication is required")
	}
	rows, err := h.repo.ListConversations(c.UserContext(), principal.Store.ID, principal.User.ID)
	if err != nil {
		return err
	}
	return response.OK(c, rows)
}

func (h *ChatConversationHandler) Create(c *fiber.Ctx) error {
	principal, ok := middleware.Principal(c)
	if !ok {
		return response.Fail(c, fiber.StatusUnauthorized, "UNAUTHENTICATED", "authentication is required")
	}
	var req createConversationRequest
	if err := c.BodyParser(&req); err != nil {
		return response.Fail(c, fiber.StatusBadRequest, "INVALID_REQUEST", "invalid request body")
	}
	req.Title = strings.TrimSpace(req.Title)
	if details := h.validator.Struct(req); len(details) > 0 {
		return response.Fail(c, fiber.StatusUnprocessableEntity, "VALIDATION_ERROR", "validation failed", details...)
	}
	conv, err := h.repo.CreateConversation(c.UserContext(), principal.Store.ID, principal.User.ID, req.Title)
	if err != nil {
		return err
	}
	return response.Created(c, conv)
}

func (h *ChatConversationHandler) Delete(c *fiber.Ctx) error {
	principal, ok := middleware.Principal(c)
	if !ok {
		return response.Fail(c, fiber.StatusUnauthorized, "UNAUTHENTICATED", "authentication is required")
	}
	if err := h.repo.DeleteConversation(c.UserContext(), principal.Store.ID, principal.User.ID, c.Params("id")); err != nil {
		if errors.Is(err, repository.ErrChatConversationNotFound) {
			return response.Fail(c, fiber.StatusNotFound, "CONVERSATION_NOT_FOUND", "chat conversation not found")
		}
		return err
	}
	return c.SendStatus(fiber.StatusNoContent)
}

func (h *ChatConversationHandler) ListMessages(c *fiber.Ctx) error {
	principal, ok := middleware.Principal(c)
	if !ok {
		return response.Fail(c, fiber.StatusUnauthorized, "UNAUTHENTICATED", "authentication is required")
	}
	rows, err := h.repo.ListMessages(c.UserContext(), principal.Store.ID, principal.User.ID, c.Params("id"))
	if err != nil {
		if errors.Is(err, repository.ErrChatConversationNotFound) {
			return response.Fail(c, fiber.StatusNotFound, "CONVERSATION_NOT_FOUND", "chat conversation not found")
		}
		return err
	}
	return response.OK(c, rows)
}

func (h *ChatConversationHandler) AddMessage(c *fiber.Ctx) error {
	principal, ok := middleware.Principal(c)
	if !ok {
		return response.Fail(c, fiber.StatusUnauthorized, "UNAUTHENTICATED", "authentication is required")
	}
	var req saveChatMessageRequest
	if err := c.BodyParser(&req); err != nil {
		return response.Fail(c, fiber.StatusBadRequest, "INVALID_REQUEST", "invalid request body")
	}
	req.Metadata = strings.TrimSpace(req.Metadata)
	if details := h.validator.Struct(req); len(details) > 0 {
		return response.Fail(c, fiber.StatusUnprocessableEntity, "VALIDATION_ERROR", "validation failed", details...)
	}
	msg, err := h.repo.AddMessage(c.UserContext(), principal.Store.ID, principal.User.ID, c.Params("id"), req.Role, req.Content, req.Metadata)
	if err != nil {
		if errors.Is(err, repository.ErrChatConversationNotFound) {
			return response.Fail(c, fiber.StatusNotFound, "CONVERSATION_NOT_FOUND", "chat conversation not found")
		}
		return err
	}
	return response.Created(c, msg)
}

func (h *ChatConversationHandler) SetFeedback(c *fiber.Ctx) error {
	principal, ok := middleware.Principal(c)
	if !ok {
		return response.Fail(c, fiber.StatusUnauthorized, "UNAUTHENTICATED", "authentication is required")
	}
	var req saveChatFeedbackRequest
	if err := c.BodyParser(&req); err != nil {
		return response.Fail(c, fiber.StatusBadRequest, "INVALID_REQUEST", "invalid request body")
	}
	if req.Feedback != "" && req.Feedback != "like" && req.Feedback != "dislike" {
		return response.Fail(c, fiber.StatusUnprocessableEntity, "VALIDATION_ERROR", "feedback must be like, dislike, or empty",
			response.Detail{Field: "feedback", Message: "must be one of: like dislike or empty"})
	}
	if details := h.validator.Struct(req); len(details) > 0 {
		return response.Fail(c, fiber.StatusUnprocessableEntity, "VALIDATION_ERROR", "validation failed", details...)
	}
	err := h.repo.SetFeedback(c.UserContext(), principal.Store.ID, principal.User.ID, c.Params("id"), req.Content, req.Feedback)
	if err != nil {
		if errors.Is(err, repository.ErrChatConversationNotFound) {
			return response.Fail(c, fiber.StatusNotFound, "CONVERSATION_NOT_FOUND", "chat conversation not found")
		}
		if errors.Is(err, repository.ErrChatMessageNotFound) {
			return response.Fail(c, fiber.StatusNotFound, "MESSAGE_NOT_FOUND", "chat message not found")
		}
		return err
	}
	return c.SendStatus(fiber.StatusNoContent)
}
