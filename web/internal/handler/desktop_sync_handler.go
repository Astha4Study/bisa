package handler

import (
	"errors"
	"strings"

	"github.com/gofiber/fiber/v2"

	"bisa/internal/middleware"
	"bisa/internal/model"
	"bisa/internal/repository"
	"bisa/pkg/response"
	"bisa/pkg/validator"
)

// DesktopSyncHandler shares local source metadata and sync logs between the
// desktop client and the web dashboard of the same store.
type DesktopSyncHandler struct {
	repo      repository.DesktopSyncRepository
	validator *validator.Validator
}

func NewDesktopSyncHandler(repo repository.DesktopSyncRepository, v *validator.Validator) *DesktopSyncHandler {
	return &DesktopSyncHandler{repo: repo, validator: v}
}

type desktopSourcePayload struct {
	ID       string `json:"id"`
	Folder   string `json:"folder" validate:"required,max=500"`
	FileName string `json:"file_name" validate:"required,max=255"`
	FilePath string `json:"file_path" validate:"required,max=1000"`
	Kind     string `json:"kind" validate:"max=120"`
	Schema   string `json:"schema" validate:"max=500"`
	Rows     int64  `json:"rows" validate:"gte=0"`
	Enabled  *bool  `json:"enabled"`
}

type saveDesktopSourcesRequest struct {
	Sources []desktopSourcePayload `json:"sources" validate:"required,max=500,dive"`
}

type desktopLogPayload struct {
	Source     string `json:"source" validate:"required,max=255"`
	Folder     string `json:"folder" validate:"max=500"`
	Change     string `json:"change" validate:"required,max=255"`
	Detail     string `json:"detail" validate:"max=1000"`
	Status     string `json:"status" validate:"required,oneof=Berhasil Menunggu Gate Gagal"`
	DurationMS int64  `json:"duration_ms" validate:"gte=0"`
	SizeBytes  int64  `json:"size_bytes" validate:"gte=0"`
}

type addDesktopLogsRequest struct {
	Logs []desktopLogPayload `json:"logs" validate:"required,max=200,dive"`
}

// ListSources returns only the current store's desktop sources.
func (h *DesktopSyncHandler) ListSources(c *fiber.Ctx) error {
	principal, ok := middleware.Principal(c)
	if !ok {
		return response.Fail(c, fiber.StatusUnauthorized, "UNAUTHENTICATED", "authentication is required")
	}
	sources, err := h.repo.ListSources(c.UserContext(), principal.Store.ID)
	if err != nil {
		return err
	}
	return response.OK(c, sources)
}

// SaveSources upserts the sources a desktop client reports for its own store.
func (h *DesktopSyncHandler) SaveSources(c *fiber.Ctx) error {
	principal, ok := middleware.Principal(c)
	if !ok {
		return response.Fail(c, fiber.StatusUnauthorized, "UNAUTHENTICATED", "authentication is required")
	}
	var req saveDesktopSourcesRequest
	if err := c.BodyParser(&req); err != nil {
		return response.Fail(c, fiber.StatusBadRequest, "INVALID_REQUEST", "invalid request body")
	}
	if details := h.validator.Struct(req); len(details) > 0 {
		return response.Fail(c, fiber.StatusUnprocessableEntity, "VALIDATION_ERROR", "validation failed", details...)
	}
	sources := make([]model.DesktopSource, 0, len(req.Sources))
	for _, item := range req.Sources {
		enabled := true
		if item.Enabled != nil {
			enabled = *item.Enabled
		}
		sources = append(sources, model.DesktopSource{
			ID:       strings.TrimSpace(item.ID),
			Folder:   strings.TrimSpace(item.Folder),
			FileName: strings.TrimSpace(item.FileName),
			FilePath: strings.TrimSpace(item.FilePath),
			Kind:     strings.TrimSpace(item.Kind),
			Schema:   strings.TrimSpace(item.Schema),
			Rows:     item.Rows,
			Enabled:  enabled,
		})
	}
	saved, err := h.repo.SaveSources(c.UserContext(), principal.Store.ID, sources)
	if err != nil {
		return err
	}
	return response.OK(c, saved)
}

// DeleteSource removes one source from the current store only.
func (h *DesktopSyncHandler) DeleteSource(c *fiber.Ctx) error {
	principal, ok := middleware.Principal(c)
	if !ok {
		return response.Fail(c, fiber.StatusUnauthorized, "UNAUTHENTICATED", "authentication is required")
	}
	if err := h.repo.DeleteSource(c.UserContext(), principal.Store.ID, c.Params("id")); err != nil {
		if errors.Is(err, repository.ErrDesktopSourceNotFound) {
			return response.Fail(c, fiber.StatusNotFound, "SOURCE_NOT_FOUND", "desktop source not found")
		}
		return err
	}
	return c.SendStatus(fiber.StatusNoContent)
}

// ListLogs returns the newest sync logs of the current store.
func (h *DesktopSyncHandler) ListLogs(c *fiber.Ctx) error {
	principal, ok := middleware.Principal(c)
	if !ok {
		return response.Fail(c, fiber.StatusUnauthorized, "UNAUTHENTICATED", "authentication is required")
	}
	logs, err := h.repo.ListLogs(c.UserContext(), principal.Store.ID, 100)
	if err != nil {
		return err
	}
	return response.OK(c, logs)
}

// AddLogs appends sync events reported by a desktop client of this store.
func (h *DesktopSyncHandler) AddLogs(c *fiber.Ctx) error {
	principal, ok := middleware.Principal(c)
	if !ok {
		return response.Fail(c, fiber.StatusUnauthorized, "UNAUTHENTICATED", "authentication is required")
	}
	var req addDesktopLogsRequest
	if err := c.BodyParser(&req); err != nil {
		return response.Fail(c, fiber.StatusBadRequest, "INVALID_REQUEST", "invalid request body")
	}
	if details := h.validator.Struct(req); len(details) > 0 {
		return response.Fail(c, fiber.StatusUnprocessableEntity, "VALIDATION_ERROR", "validation failed", details...)
	}
	logs := make([]model.DesktopSyncLog, 0, len(req.Logs))
	for _, item := range req.Logs {
		logs = append(logs, model.DesktopSyncLog{
			Source:     strings.TrimSpace(item.Source),
			Folder:     strings.TrimSpace(item.Folder),
			Change:     strings.TrimSpace(item.Change),
			Detail:     strings.TrimSpace(item.Detail),
			Status:     item.Status,
			DurationMS: item.DurationMS,
			SizeBytes:  item.SizeBytes,
		})
	}
	if err := h.repo.AddLogs(c.UserContext(), principal.Store.ID, logs); err != nil {
		return err
	}
	return c.SendStatus(fiber.StatusNoContent)
}
