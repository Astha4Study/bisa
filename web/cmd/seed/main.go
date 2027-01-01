package main

import (
	"context"
	"database/sql"
	"log"
	"os"
	"strings"
	"time"

	_ "github.com/jackc/pgx/v5/stdlib"

	"bisa/cmd/seed/seeders"
	"bisa/internal/config"
	"bisa/internal/repository"
)

func main() {
	cfg, err := config.Load()
	if err != nil {
		log.Fatalf("load config: %v", err)
	}
	if cfg.DatabaseURL == "" {
		log.Fatal("DATABASE_URL is required")
	}

	password := getEnv("SEED_PASSWORD", "password")
	storeName := getEnv("SEED_STORE_NAME", "BISA Local Development")
	storeSlug := getEnv("SEED_STORE_SLUG", "bisa-local-development")

	accounts := []seeders.Account{
		{Email: "owner@example.com", Name: "Owner", Role: "owner"},
		{Email: "staff@example.com", Name: "Staff", Role: "staff"},
		{Email: "superadmin@example.com", Name: "Superadmin", Role: "superadmin"},
	}
	if customEmail := strings.ToLower(strings.TrimSpace(os.Getenv("SEED_EMAIL"))); customEmail != "" {
		accounts = []seeders.Account{{
			Email: customEmail,
			Name:  getEnv("SEED_NAME", "Local User"),
			Role:  strings.ToLower(strings.TrimSpace(getEnv("SEED_ROLE", "owner"))),
		}}
	}

	db, err := sql.Open("pgx", cfg.DatabaseURL)
	if err != nil {
		log.Fatalf("open PostgreSQL connection: %v", err)
	}
	defer db.Close()

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	if err := db.PingContext(ctx); err != nil {
		log.Fatalf("connect to PostgreSQL: %v", err)
	}

	stores := repository.NewPostgresStoreRepository(db)
	roles := repository.NewPostgresRoleRepository(db)
	users := repository.NewPostgresUserRepository(db)

	store, err := stores.EnsureBySlug(ctx, storeName, storeSlug)
	if err != nil {
		log.Fatalf("ensure store: %v", err)
	}

	if err := seeders.SeedRoles(ctx, roles, store.ID); err != nil {
		log.Fatalf("seed roles: %v", err)
	}

	seeded, err := seeders.SeedUsers(ctx, users, roles, store.ID, password, accounts)
	if err != nil {
		log.Fatalf("seed users: %v", err)
	}

	for _, user := range seeded {
		log.Printf("seeded user: email=%s password=%s store=%s role=%s", user.Email, password, store.Slug, user.Role)
	}
}

func getEnv(key, fallback string) string {
	if value := strings.TrimSpace(os.Getenv(key)); value != "" {
		return value
	}
	return fallback
}
