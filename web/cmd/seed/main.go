package main

import (
	"context"
	"database/sql"
	"log"
	"os"
	"strings"
	"time"

	_ "github.com/jackc/pgx/v5/stdlib"
	"golang.org/x/crypto/bcrypt"

	"bisa/internal/config"
	"bisa/internal/model"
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

	email := strings.ToLower(strings.TrimSpace(getEnv("SEED_EMAIL", "user@example.com")))
	password := getEnv("SEED_PASSWORD", "password")
	name := getEnv("SEED_NAME", "Local User")
	roleName := strings.ToLower(strings.TrimSpace(getEnv("SEED_ROLE", "owner")))
	storeName := getEnv("SEED_STORE_NAME", "BISA Local Development")
	storeSlug := getEnv("SEED_STORE_SLUG", "bisa-local-development")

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

	if err := roles.EnsureSystemRoles(ctx, store.ID); err != nil {
		log.Fatalf("ensure system roles: %v", err)
	}

	passwordHash, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		log.Fatalf("hash password: %v", err)
	}

	var user model.User
	existing, found, err := users.FindByEmail(ctx, store.ID, email)
	if err != nil {
		log.Fatalf("find user: %v", err)
	}
	if found {
		existing.PasswordHash = string(passwordHash)
		existing.Name = name
		existing.Role = roleName
		existing.IsActive = true
		updated, ok, err := users.Update(ctx, store.ID, existing)
		if err != nil {
			log.Fatalf("update user: %v", err)
		}
		if !ok {
			log.Fatalf("update user: user %s not found", email)
		}
		user = updated
	} else {
		created, err := users.Create(ctx, store.ID, model.User{
			StoreID:      store.ID,
			Email:        email,
			PasswordHash: string(passwordHash),
			Name:         name,
			Role:         roleName,
			IsActive:     true,
		})
		if err != nil {
			log.Fatalf("create user: %v", err)
		}
		user = created
	}

	role, ok, err := roles.FindByName(ctx, store.ID, roleName)
	if err != nil {
		log.Fatalf("find role %s: %v", roleName, err)
	}
	if !ok {
		log.Fatalf("role %q not found in store %s", roleName, store.Slug)
	}
	if err := roles.Assign(ctx, store.ID, user.ID, role.ID, user.ID); err != nil {
		log.Fatalf("assign role: %v", err)
	}

	log.Printf("seeded user: email=%s password=%s store=%s role=%s", email, password, store.Slug, role.Name)
}

func getEnv(key, fallback string) string {
	if value := strings.TrimSpace(os.Getenv(key)); value != "" {
		return value
	}
	return fallback
}
