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

// Dependencies are the repositories the API needs. Keeping them in one struct
// keeps wiring readable as new tables (RBAC, invites) are added.
type Dependencies struct {
	Users          repository.UserRepository
	Stores         repository.StoreRepository
	Roles          repository.RoleRepository
	Invites        repository.InviteRepository
	Sessions       repository.SessionRepository
	DesktopSync    repository.DesktopSyncRepository
	SessionTTL     time.Duration
	DefaultStoreID string
}

// New builds the Fiber app: config, middleware, dependencies and routes.
func New(cfg *config.Config, deps Dependencies) *fiber.App {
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
	registerAPI(app, cfg, deps)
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

func registerAPI(app *fiber.App, cfg *config.Config, deps Dependencies) {
	healthHandler := handler.NewHealthHandler()
	app.Get("/health", healthHandler.Liveness)
	app.Get("/ready", healthHandler.Readiness)

	v := validator.New()

	userService := service.NewUserService(deps.Users)
	userHandler := handler.NewUserHandler(userService, v, deps.DefaultStoreID)

	authService := service.NewAuthService(
		deps.Users, deps.Stores, deps.Roles, deps.Invites, deps.Sessions, deps.SessionTTL,
		service.GoogleOAuthConfig{
			ClientID:     cfg.GoogleClientID,
			ClientSecret: cfg.GoogleClientSecret,
			RedirectURL:  cfg.GoogleRedirectURL,
		},
	)
	authHandler := handler.NewAuthHandler(authService, v, handler.GoogleOAuthOptions{
		ClientID:    cfg.GoogleClientID,
		RedirectURL: cfg.GoogleRedirectURL,
		FrontendURL: cfg.FrontendURL,
	})
	joinRequestHandler := handler.NewJoinRequestHandler(authService)

	storeService := service.NewStoreService(deps.Stores)
	storeHandler := handler.NewStoreHandler(storeService, v)

	api := app.Group("/api/v1")

	auth := api.Group("/auth")
	auth.Post("/register", authHandler.Register)
	auth.Post("/login", authHandler.Login)
	auth.Get("/google", authHandler.GoogleLogin)
	auth.Get("/google/callback", authHandler.GoogleCallback)

	// Protected: a valid bearer token is required for everything below.
	auth.Get("/me", middleware.Auth(authService), authHandler.Me)
	auth.Get("/join-status", middleware.Auth(authService), joinRequestHandler.Status)
	auth.Post("/logout", middleware.Auth(authService), authHandler.Logout)

	store := api.Group("/store", middleware.Auth(authService), middleware.RequirePermission("workspace.manage"))
	store.Put("", storeHandler.Update)

	invitations := api.Group("/invitations", middleware.Auth(authService), middleware.RequirePermission("invite.manage"))
	invitationHandler := handler.NewInvitationHandler(deps.Invites, deps.Users, v, cfg.FrontendURL, cfg.ResendAPIKey, cfg.ResendFrom)
	invitations.Post("", invitationHandler.Create)
	invitations.Get("", invitationHandler.List)
	invitations.Get("/email-template", invitationHandler.Preview)
	invitations.Get("/join-requests", joinRequestHandler.ListPending)
	invitations.Post("/join-requests/:id/approve", joinRequestHandler.Approve)
	invitations.Post("/join-requests/:id/reject", joinRequestHandler.Reject)

	users := api.Group("/users", middleware.Auth(authService), middleware.RequirePermission("user.manage"))
	users.Get("", userHandler.List)
	users.Post("", userHandler.Create)
	users.Get("/:id", userHandler.Get)
	users.Put("/:id", userHandler.Update)
	users.Delete("/:id", userHandler.Delete)

	chatModels := []string{"kenari-free"}
	if cfg.KenariModel != "" && cfg.KenariModel != "kenari-free" {
		chatModels = append([]string{cfg.KenariModel}, chatModels...)
	}
	chatHandler := handler.NewChatHandler(cfg.KenariAPIKey, cfg.KenariBaseURL, cfg.KenariModel, chatModels)
	chat := api.Group("/chat")
	chat.Get("/models", chatHandler.Models)
	chat.Post("", chatHandler.Chat)
	chat.Post("/stream", chatHandler.ChatStream)

	deviceHandler := handler.NewDeviceHandler(authService, v)
	devices := api.Group("/devices", middleware.Auth(authService))
	devices.Get("", deviceHandler.List)
	devices.Post("", deviceHandler.Register)
	devices.Delete("/:id", deviceHandler.Revoke)

	desktopHandler := handler.NewDesktopSyncHandler(deps.DesktopSync, v)
	desktop := api.Group("/desktop", middleware.Auth(authService))
	desktop.Get("/sources", desktopHandler.ListSources)
	desktop.Get("/logs", desktopHandler.ListLogs)
	desktop.Post("/sources", middleware.RequirePermission("desktop.sync"), desktopHandler.SaveSources)
	desktop.Delete("/sources/:id", middleware.RequirePermission("desktop.sync"), desktopHandler.DeleteSource)
	desktop.Post("/logs", middleware.RequirePermission("desktop.sync"), desktopHandler.AddLogs)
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
