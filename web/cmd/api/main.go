package main

import (
	"context"
	"database/sql"
	"log"
	"os"
	"os/signal"
	"strings"
	"syscall"
	"time"

	_ "github.com/jackc/pgx/v5/stdlib"

	"bisa/internal/config"
	"bisa/internal/database"
	"bisa/internal/repository"
	"bisa/internal/router"
)

func main() {
	cfg, err := config.Load()
	if err != nil {
		log.Fatalf("load config: %v", err)
	}

	// Without JWT, this fixed-store mode is safe only for local development.
	if !strings.EqualFold(cfg.Env, "development") {
		log.Fatal("user API currently supports development mode only; JWT authentication is not implemented")
	}
	if cfg.Host != "127.0.0.1" && cfg.Host != "localhost" {
		log.Fatal("without JWT, set HOST=127.0.0.1 so the API is only reachable locally")
	}
	if cfg.DatabaseURL == "" {
		log.Fatal("DATABASE_URL is required")
	}

	db, err := sql.Open("pgx", cfg.DatabaseURL)
	if err != nil {
		log.Fatalf("open PostgreSQL connection: %v", err)
	}
	defer db.Close()

	db.SetMaxOpenConns(25)
	db.SetMaxIdleConns(5)
	db.SetConnMaxLifetime(5 * time.Minute)

	pingCtx, cancelPing := context.WithTimeout(context.Background(), 5*time.Second)
	if err := db.PingContext(pingCtx); err != nil {
		cancelPing()
		log.Fatalf("connect to PostgreSQL: %v", err)
	}
	cancelPing()

	// Remote databases (e.g. Neon) can take a while to wake and apply every
	// pending migration, so schema startup gets the same budget as cmd/migrate.
	startupCtx, cancelStartup := context.WithTimeout(context.Background(), 2*time.Minute)
	// Apply pending SQL migrations at startup so the API schema always matches
	// the code (e.g. desktop sync tables), without a separate migrate step.
	migrationsDir := strings.TrimSpace(os.Getenv("MIGRATIONS_DIR"))
	if migrationsDir == "" {
		migrationsDir = "./migrations"
	}
	if applied, err := database.Run(startupCtx, db, migrationsDir); err != nil {
		cancelStartup()
		log.Fatalf("apply migrations: %v", err)
	} else if applied > 0 {
		log.Printf("applied %d pending migration(s)", applied)
	}

	storeID, err := ensureDevelopmentStore(startupCtx, db)
	if err == nil {
		err = ensureUserAvatarColumn(startupCtx, db)
	}
	cancelStartup()
	if err != nil {
		log.Fatalf("ensure development schema: %v", err)
	}

	app := router.New(cfg, router.Dependencies{
		Users:          repository.NewPostgresUserRepository(db),
		Stores:         repository.NewPostgresStoreRepository(db),
		Roles:          repository.NewPostgresRoleRepository(db),
		Invites:        repository.NewPostgresInviteRepository(db),
		Sessions:       repository.NewPostgresSessionRepository(db),
		MagicLinks:     repository.NewPostgresMagicLinkRepository(db),
		Verifications:  repository.NewPostgresEmailVerificationRepository(db),
		DesktopSync:    repository.NewPostgresDesktopSyncRepository(db),
		Conversations:  repository.NewPostgresConversationRepository(db),
		Gateway:        repository.NewPostgresGatewayRepository(db),
		SessionTTL:     cfg.SessionTTL,
		DefaultStoreID: storeID,
	})
	serverErr := make(chan error, 1)
	go func() {
		log.Printf("%s listening on http://%s (env=%s)", cfg.AppName, cfg.Addr(), cfg.Env)
		serverErr <- app.Listen(cfg.Addr())
	}()

	quit := make(chan os.Signal, 1)
	signal.Notify(quit, os.Interrupt, syscall.SIGTERM)
	select {
	case err := <-serverErr:
		if err != nil {
			log.Printf("server error: %v", err)
		}
	case sig := <-quit:
		log.Printf("signal %s received, shutting down gracefully...", sig)
	}
	signal.Stop(quit)

	shutdownCtx, cancel := context.WithTimeout(context.Background(), cfg.ShutdownTimeout)
	defer cancel()
	if err := app.ShutdownWithContext(shutdownCtx); err != nil {
		log.Printf("graceful shutdown failed: %v", err)
	}
	log.Println("server stopped")
}

func ensureDevelopmentStore(ctx context.Context, db *sql.DB) (string, error) {
	var storeID string
	err := db.QueryRowContext(ctx, `
		INSERT INTO stores (name, slug)
		VALUES ('BISA Local Development', 'bisa-local-development')
		ON CONFLICT (slug) DO UPDATE SET updated_at = now()
		RETURNING id::text`,
	).Scan(&storeID)
	if err != nil {
		return "", err
	}
	return storeID, nil
}

func ensureUserAvatarColumn(ctx context.Context, db *sql.DB) error {
	_, err := db.ExecContext(ctx, `ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar VARCHAR(100) NOT NULL DEFAULT ''`)
	return err
}
