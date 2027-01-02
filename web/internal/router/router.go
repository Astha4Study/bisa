package router

import (
	"errors"
	"log"
	"math"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/compress"
	"github.com/gofiber/fiber/v2/middleware/cors"
	"github.com/gofiber/fiber/v2/middleware/helmet"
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
	MagicLinks     repository.MagicLinkRepository
	Verifications  repository.EmailVerificationRepository
	DesktopSync    repository.DesktopSyncRepository
	Conversations  repository.ConversationRepository
	Gateway        repository.GatewayRepository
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

	authService := newAuthService(cfg, deps)
	registerMiddleware(app, cfg, authService)
	registerAPI(app, cfg, deps, authService)
	registerClient(app, cfg)
	app.Use(notFound)

	return app
}

func newAuthService(cfg *config.Config, deps Dependencies) service.AuthService {
	return service.NewAuthService(
		deps.Users, deps.Stores, deps.Roles, deps.Invites, deps.Sessions, deps.MagicLinks, deps.Verifications, deps.SessionTTL,
		service.GoogleOAuthConfig{
			ClientID:     cfg.GoogleClientID,
			ClientSecret: cfg.GoogleClientSecret,
			RedirectURL:  cfg.GoogleRedirectURL,
		},
	)
}

func registerMiddleware(app *fiber.App, cfg *config.Config, authService service.AuthService) {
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
	app.Use(newRateLimitMiddleware(cfg, authService))
}

func registerAPI(app *fiber.App, cfg *config.Config, deps Dependencies, authService service.AuthService) {
	healthHandler := handler.NewHealthHandler()
	app.Get("/health", healthHandler.Liveness)
	app.Get("/ready", healthHandler.Readiness)

	v := validator.New()

	userService := service.NewUserService(deps.Users)
	userHandler := handler.NewUserHandler(userService, v, deps.DefaultStoreID)

	authHandler := handler.NewAuthHandler(authService, v, handler.GoogleOAuthOptions{
		ClientID:    cfg.GoogleClientID,
		RedirectURL: cfg.GoogleRedirectURL,
		FrontendURL: cfg.FrontendURL,
	}, smtpConfig(cfg))
	joinRequestHandler := handler.NewJoinRequestHandler(authService)
	magicLinkHandler := handler.NewMagicLinkHandler(authService, v, cfg.FrontendURL, smtpConfig(cfg))
	verifyEmailHandler := handler.NewEmailVerificationHandler(authService, v, cfg.FrontendURL, smtpConfig(cfg))
	accessSummaryHandler := handler.NewAccessSummaryHandler(userService, deps.Invites, authService)

	storeService := service.NewStoreService(deps.Stores)
	storeHandler := handler.NewStoreHandler(storeService, v)

	api := app.Group("/api/v1")

	auth := api.Group("/auth")
	auth.Post("/register", authHandler.Register)
	auth.Post("/login", authHandler.Login)
	auth.Post("/magic-link", magicLinkHandler.Request)
	auth.Post("/magic-link/verify", magicLinkHandler.Verify)
	auth.Post("/verify-email", verifyEmailHandler.Request)
	auth.Post("/verify-email/confirm", verifyEmailHandler.Confirm)
	auth.Get("/google", authHandler.GoogleLogin)
	auth.Get("/google/callback", authHandler.GoogleCallback)

	// Protected: a valid bearer token is required for everything below.
	auth.Get("/me", middleware.Auth(authService), authHandler.Me)
	auth.Get("/join-status", middleware.Auth(authService), joinRequestHandler.Status)
	auth.Post("/logout", middleware.Auth(authService), authHandler.Logout)

	store := api.Group("/store", middleware.Auth(authService), middleware.RequirePermission("workspace.manage"))
	store.Put("", storeHandler.Update)

	invitations := api.Group("/invitations", middleware.Auth(authService), middleware.RequirePermission("invite.manage"))
	invitationHandler := handler.NewInvitationHandler(deps.Invites, deps.Users, v, cfg.FrontendURL, smtpConfig(cfg))
	invitations.Post("", invitationHandler.Create)
	invitations.Get("", invitationHandler.List)
	invitations.Get("/email-template", invitationHandler.Preview)
	invitations.Get("/join-requests", joinRequestHandler.ListPending)
	invitations.Post("/join-requests/:id/approve", joinRequestHandler.Approve)
	invitations.Post("/join-requests/:id/reject", joinRequestHandler.Reject)

	// Ringkasan anggota hanya-baca untuk semua peran login (staf dapat melihat
	// pemilik dan rekan staf tanpa wewenang kelola user).
	api.Get("/members", middleware.Auth(authService), userHandler.ListMembers)
	// Satu request untuk kartu Hak Akses & Peran (anggota + undangan + antrean
	// gabung) agar polling dashboard tidak menghabiskan rate limit.
	api.Get("/access-summary", middleware.Auth(authService), accessSummaryHandler.Summary)

	users := api.Group("/users", middleware.Auth(authService), middleware.RequirePermission("user.manage"))
	users.Get("", userHandler.List)
	users.Post("", userHandler.Create)
	users.Get("/:id", userHandler.Get)
	users.Put("/:id", userHandler.Update)
	users.Delete("/:id", userHandler.Delete)

	gatewayRepo := deps.Gateway
	if gatewayRepo == nil {
		gatewayRepo = repository.NewInMemoryGatewayRepository()
	}
	gatewayService := service.NewGatewayService(gatewayRepo)
	gatewayHandler := handler.NewGatewayHandler(gatewayService)
	overviewHandler := handler.NewOverviewHandler(service.NewOverviewService(gatewayRepo, deps.DesktopSync))
	api.Get("/overview", middleware.Auth(authService), overviewHandler.Get)
	superadmin := api.Group("/superadmin", middleware.Auth(authService))
	superadmin.Get("/providers", gatewayHandler.ListProviders)
	superadmin.Post("/providers", gatewayHandler.SaveProvider)
	superadmin.Delete("/providers/:id", gatewayHandler.DeleteProvider)
	superadmin.Post("/providers/:id/test", gatewayHandler.TestProvider)
	superadmin.Get("/pricing", gatewayHandler.ListPricing)
	superadmin.Put("/pricing", gatewayHandler.SavePricing)
	superadmin.Get("/logs", gatewayHandler.ListLogs)
	superadmin.Get("/telemetry", gatewayHandler.Telemetry)

	chatHandler := handler.NewChatHandler("", "", "", nil)
	chatHandler.SetGateway(gatewayService)
	chat := api.Group("/chat")
	chat.Get("/models", chatHandler.Models)
	chat.Post("", chatHandler.Chat)
	chat.Post("/stream", chatHandler.ChatStream)

	conversationRepo := deps.Conversations
	if conversationRepo == nil {
		conversationRepo = repository.NewInMemoryConversationRepository()
	}
	chatHandler.SetFeedbackExamples(conversationRepo)
	if deps.DesktopSync != nil {
		chatHandler.SetDesktopSources(deps.DesktopSync)
	}
	conversationHandler := handler.NewChatConversationHandler(conversationRepo, v)
	conversations := chat.Group("/conversations", middleware.Auth(authService))
	conversations.Get("", conversationHandler.List)
	conversations.Post("", conversationHandler.Create)
	conversations.Delete("/:id", conversationHandler.Delete)
	conversations.Get("/:id/messages", conversationHandler.ListMessages)
	conversations.Post("/:id/messages", conversationHandler.AddMessage)
	conversations.Post("/:id/feedback", conversationHandler.SetFeedback)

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
func smtpConfig(cfg *config.Config) handler.MailerConfig {
	return handler.MailerConfig{
		Host: cfg.SMTPHost,
		Port: cfg.SMTPPort,
		User: cfg.SMTPUser,
		Pass: cfg.SMTPPass,
		From: cfg.SMTPFrom,
	}
}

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

// bearerTokenFromHeader extracts the token from an "Authorization: Bearer <token>"
// header. It returns an error for missing or malformed headers.
func bearerTokenFromHeader(header string) (string, error) {
	header = strings.TrimSpace(header)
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

// newRateLimitMiddleware builds the global rate limiter. Valid bearer sessions
// get an independent bucket; missing, malformed, or invalid tokens fall back to
// the client IP so an arbitrary Authorization header cannot evade the limit.
//
// Hitungan disimpan di sini (mutex + peta sederhana) alih-alih memakai Storage
// bawaan fiber, karena limiter bawaan hanya meng-update storage lewat goroutine
// `manager.set`: burst paralel bisa membaca counter lama dan lolos dari batas.
func newRateLimitMiddleware(cfg *config.Config, auth service.AuthService) fiber.Handler {
	maxHits := cfg.RateLimitMax
	if maxHits <= 0 {
		maxHits = 100
	}
	window := cfg.RateLimitWindow
	if window <= 0 {
		window = time.Minute
	}

	var mu sync.Mutex
	counters := make(map[string]rateLimitHit)
	terakhirBersih := time.Now()

	return func(c *fiber.Ctx) error {
		if c.Path() == "/health" || c.Path() == "/ready" {
			return c.Next()
		}

		token, err := bearerTokenFromHeader(c.Get(fiber.HeaderAuthorization))
		key := "ip:" + c.IP()
		if err == nil {
			if principal, authErr := auth.Authenticate(c.UserContext(), token); authErr == nil {
				key = "session:" + principal.SessionID
				middleware.SetPrincipal(c, principal)
			}
		}

		now := time.Now()
		mu.Lock()
		if now.Sub(terakhirBersih) > window {
			for k, hit := range counters {
				if now.After(hit.exp) {
					delete(counters, k)
				}
			}
			terakhirBersih = now
		}
		hit, ok := counters[key]
		if !ok || now.After(hit.exp) {
			hit = rateLimitHit{exp: now.Add(window)}
		}
		hit.count++
		counters[key] = hit
		sisa := maxHits - hit.count
		retrySetelah := time.Until(hit.exp)
		mu.Unlock()

		c.Set("X-RateLimit-Limit", strconv.Itoa(maxHits))
		if sisa < 0 {
			c.Set("X-RateLimit-Remaining", "0")
			c.Set(fiber.HeaderRetryAfter, strconv.Itoa(int(math.Ceil(retrySetelah.Seconds()))))
			return response.Fail(c, fiber.StatusTooManyRequests, "RATE_LIMITED", "too many requests, please try again later")
		}
		c.Set("X-RateLimit-Remaining", strconv.Itoa(sisa))
		return c.Next()
	}
}

type rateLimitHit struct {
	count int
	exp   time.Time
}
