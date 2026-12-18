package router

import (
	"log"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/compress"
	"github.com/gofiber/fiber/v2/middleware/cors"
	"github.com/gofiber/fiber/v2/middleware/helmet"
	"github.com/gofiber/fiber/v2/middleware/limiter"
	"github.com/gofiber/fiber/v2/middleware/logger"
	"github.com/gofiber/fiber/v2/middleware/recover"
	"github.com/gofiber/fiber/v2/middleware/requestid"
	"github.com/gofiber/fiber/v2/utils"

	"bisa/internal/config"
	"bisa/internal/handler"
	"bisa/internal/middleware"
	"bisa/internal/repository"
	"bisa/internal/service"
	"bisa/pkg/response"
	"bisa/pkg/validator"
)

// New builds the Fiber app: config, middleware, dependencies and routes.
func New(cfg *config.Config) *fiber.App {
	app := fiber.New(fiber.Config{
		AppName:               cfg.AppName,
		ReadTimeout:           cfg.ReadTimeout,
		WriteTimeout:          cfg.WriteTimeout,
		IdleTimeout:           cfg.IdleTimeout,
		BodyLimit:             cfg.BodyLimit,
		ErrorHandler:          middleware.ErrorHandler,
		DisableStartupMessage: cfg.IsProduction(),
	})

	registerMiddleware(app, cfg)
	registerAPI(app)
	registerClient(app, cfg)
	app.Use(notFound)

	return app
}

func registerMiddleware(app *fiber.App, cfg *config.Config) {
	app.Use(requestid.New(requestid.Config{
		Header:    fiber.HeaderXRequestID,
		Generator: utils.UUID,
	}))
	app.Use(recover.New(recover.Config{
		EnableStackTrace: !cfg.IsProduction(),
	}))
	app.Use(logger.New(logger.Config{
		Format:     "[${time}] ${locals:requestid} ${status} ${latency} ${method} ${path} ${ip}\n",
		TimeFormat: "2006-01-02 15:04:05",
	}))
	app.Use(helmet.New())
	// Fiber panics on AllowCredentials + wildcard origin, so credentials are
	// only enabled for an explicit origin allowlist.
	allowCredentials := cfg.CORSAllowOrigins != "*" && !strings.Contains(cfg.CORSAllowOrigins, "*")
	app.Use(cors.New(cors.Config{
		AllowOrigins:     cfg.CORSAllowOrigins,
		AllowMethods:     "GET,POST,PUT,PATCH,DELETE,OPTIONS",
		AllowHeaders:     "Origin,Content-Type,Accept,Authorization,X-Request-ID",
		AllowCredentials: allowCredentials,
		MaxAge:           3600,
	}))
	app.Use(compress.New())
	app.Use(limiter.New(limiter.Config{
		Max:        cfg.RateLimitMax,
		Expiration: cfg.RateLimitWindow,
		Next: func(c *fiber.Ctx) bool {
			return c.Path() == "/health" || c.Path() == "/ready"
		},
		LimitReached: func(c *fiber.Ctx) error {
			return response.Fail(c, fiber.StatusTooManyRequests, "RATE_LIMITED", "too many requests, please try again later")
		},
	}))
}

func registerAPI(app *fiber.App) {
	healthHandler := handler.NewHealthHandler()
	app.Get("/health", healthHandler.Liveness)
	app.Get("/ready", healthHandler.Readiness)

	// Dependencies are wired once here (composition root).
	userRepo := repository.NewInMemoryUserRepository()
	userService := service.NewUserService(userRepo)
	userHandler := handler.NewUserHandler(userService, validator.New())

	api := app.Group("/api/v1")
	users := api.Group("/users")
	users.Get("", userHandler.List)
	users.Post("", userHandler.Create)
	users.Get("/:id", userHandler.Get)
	users.Put("/:id", userHandler.Update)
	users.Delete("/:id", userHandler.Delete)
}

// registerClient serves the built frontend (client/dist) when it exists and
// falls back to index.html for client-side routes.
func registerClient(app *fiber.App, cfg *config.Config) {
	if !cfg.ServeClient {
		return
	}

	indexPath := filepath.Join(cfg.ClientDist, "index.html")
	if _, err := os.Stat(indexPath); err != nil {
		log.Printf("client build not found at %s, skipping static serving", cfg.ClientDist)
		return
	}

	app.Static("/", cfg.ClientDist, fiber.Static{
		Index:         "index.html",
		Compress:      true,
		CacheDuration: 10 * time.Minute,
	})

	app.Get("/*", func(c *fiber.Ctx) error {
		path := c.Path()
		if path == "/api" || strings.HasPrefix(path, "/api/") {
			return fiber.ErrNotFound
		}
		return c.SendFile(indexPath)
	})
}

func notFound(c *fiber.Ctx) error {
	return response.Fail(c, fiber.StatusNotFound, "NOT_FOUND", "route not found")
}
