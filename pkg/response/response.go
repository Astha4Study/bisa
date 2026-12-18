package response

import (
	"github.com/gofiber/fiber/v2"
)

// Envelope is the single response shape used by every endpoint.
type Envelope struct {
	Success   bool       `json:"success"`
	Data      any        `json:"data,omitempty"`
	Error     *ErrorBody `json:"error,omitempty"`
	Meta      any        `json:"meta,omitempty"`
	RequestID string     `json:"request_id,omitempty"`
}

// ErrorBody describes a failed request.
type ErrorBody struct {
	Code    string   `json:"code"`
	Message string   `json:"message"`
	Details []Detail `json:"details,omitempty"`
}

// Detail is one field-level problem (usually a validation error).
type Detail struct {
	Field   string `json:"field,omitempty"`
	Message string `json:"message"`
}

// OK sends 200 with data.
func OK(c *fiber.Ctx, data any) error {
	return c.Status(fiber.StatusOK).JSON(Envelope{
		Success:   true,
		Data:      data,
		RequestID: requestID(c),
	})
}

// OKWithMeta sends 200 with data plus metadata (pagination, counters, ...).
func OKWithMeta(c *fiber.Ctx, data, meta any) error {
	return c.Status(fiber.StatusOK).JSON(Envelope{
		Success:   true,
		Data:      data,
		Meta:      meta,
		RequestID: requestID(c),
	})
}

// Created sends 201 with data.
func Created(c *fiber.Ctx, data any) error {
	return c.Status(fiber.StatusCreated).JSON(Envelope{
		Success:   true,
		Data:      data,
		RequestID: requestID(c),
	})
}

// Fail sends an error envelope with the given HTTP status.
func Fail(c *fiber.Ctx, status int, code, message string, details ...Detail) error {
	return c.Status(status).JSON(Envelope{
		Success: false,
		Error: &ErrorBody{
			Code:    code,
			Message: message,
			Details: details,
		},
		RequestID: requestID(c),
	})
}

func requestID(c *fiber.Ctx) string {
	if id, ok := c.Locals("requestid").(string); ok {
		return id
	}
	return c.Get(fiber.HeaderXRequestID)
}
