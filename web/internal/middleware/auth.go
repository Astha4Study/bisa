package middleware

import (
	"errors"
	"strings"

	"github.com/gofiber/fiber/v2"

	"bisa/internal/service"
	"bisa/pkg/response"
)

// principalKey is the Locals key holding the authenticated service.Principal.
const principalKey = "auth.principal"

// Auth validates the bearer token and stores the principal in Locals.
func Auth(auth service.AuthService) fiber.Handler {
	return func(c *fiber.Ctx) error {
		if _, ok := Principal(c); ok {
			return c.Next()
		}

		token, err := bearerToken(c.Get(fiber.HeaderAuthorization))
		if err != nil {
			return response.Fail(c, fiber.StatusUnauthorized, "UNAUTHENTICATED", "authorization header must be 'Bearer <token>'")
		}

		principal, err := auth.Authenticate(c.UserContext(), token)
		if err != nil {
			if errors.Is(err, service.ErrInvalidToken) {
				return response.Fail(c, fiber.StatusUnauthorized, "INVALID_TOKEN", "token is invalid or expired")
			}
			return err
		}

		c.Locals(principalKey, principal)
		return c.Next()
	}
}

// RequirePermission rejects requests whose role lacks the given permission.
// It must run after Auth.
func RequirePermission(permission string) fiber.Handler {
	return func(c *fiber.Ctx) error {
		principal, ok := Principal(c)
		if !ok {
			return response.Fail(c, fiber.StatusUnauthorized, "UNAUTHENTICATED", "authentication is required")
		}
		if !principal.HasPermission(permission) {
			return response.Fail(c, fiber.StatusForbidden, "FORBIDDEN", "your role does not allow this action")
		}
		return c.Next()
	}
}

// SetPrincipal stores a principal already authenticated by trusted middleware.
func SetPrincipal(c *fiber.Ctx, principal service.Principal) {
	c.Locals(principalKey, principal)
}

// Principal returns the authenticated caller stored by Auth or trusted middleware.
func Principal(c *fiber.Ctx) (service.Principal, bool) {
	principal, ok := c.Locals(principalKey).(service.Principal)
	return principal, ok
}

func bearerToken(header string) (string, error) {
	header = strings.TrimSpace(header)
	if header == "" {
		return "", errors.New("missing authorization header")
	}
	parts := strings.SplitN(header, " ", 2)
	if len(parts) != 2 || !strings.EqualFold(parts[0], "Bearer") {
		return "", errors.New("malformed authorization header")
	}
	token := strings.TrimSpace(parts[1])
	if token == "" {
		return "", errors.New("empty bearer token")
	}
	return token, nil
}
