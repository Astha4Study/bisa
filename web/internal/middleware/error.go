package middleware

import (
	"errors"
	"log"
	"net/http"
	"strings"

	"github.com/gofiber/fiber/v2"

	"bisa/pkg/response"
)

// ErrorHandler is the single place where errors become JSON responses.
// Fiber errors (404, 405, ...) keep their status; anything else is a 500 and
// is logged with the request id instead of being leaked to the client.
func ErrorHandler(c *fiber.Ctx, err error) error {
	var fiberErr *fiber.Error
	if errors.As(err, &fiberErr) {
		return response.Fail(c, fiberErr.Code, codeFromStatus(fiberErr.Code), fiberErr.Message)
	}

	log.Printf("unhandled error (request_id=%v): %v", c.Locals("requestid"), err)
	return response.Fail(c, fiber.StatusInternalServerError, "INTERNAL_SERVER_ERROR", "something went wrong")
}

func codeFromStatus(status int) string {
	text := http.StatusText(status)
	if text == "" {
		return "ERROR"
	}
	return strings.ToUpper(strings.ReplaceAll(text, " ", "_"))
}
