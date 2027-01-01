package config

import (
	"fmt"
	"net"
	"os"
	"strconv"
	"strings"
	"time"

	"github.com/joho/godotenv"
)

// Config holds every environment-driven setting of the server.
type Config struct {
	AppName            string
	Env                string
	Host               string
	Port               string
	DatabaseURL        string
	ReadTimeout        time.Duration
	WriteTimeout       time.Duration
	IdleTimeout        time.Duration
	ShutdownTimeout    time.Duration
	BodyLimit          int
	CORSAllowOrigins   string
	RateLimitMax       int
	RateLimitWindow    time.Duration
	ClientDist         string
	ServeClient        bool
	SessionTTL         time.Duration
	GoogleClientID     string
	GoogleClientSecret string
	GoogleRedirectURL  string
	FrontendURL        string
	KenariAPIKey       string
	KenariBaseURL      string
	KenariModel        string
	SMTPHost           string
	SMTPPort           string
	SMTPUser           string
	SMTPPass           string
	SMTPFrom           string
}

// Load reads .env (optional) and the process environment into a Config.
func Load() (*Config, error) {
	// .env is optional: in containers/production real env vars are used.
	_ = godotenv.Load(".env", "../.env")

	cfg := &Config{
		AppName:            getEnv("APP_NAME", "bisa-api"),
		Env:                getEnv("APP_ENV", "development"),
		Host:               getEnv("HOST", "127.0.0.1"),
		Port:               getEnv("PORT", "8080"),
		DatabaseURL:        getEnv("DATABASE_URL", ""),
		ReadTimeout:        getDuration("READ_TIMEOUT", 10*time.Second),
		WriteTimeout:       getDuration("WRITE_TIMEOUT", 15*time.Second),
		IdleTimeout:        getDuration("IDLE_TIMEOUT", 60*time.Second),
		ShutdownTimeout:    getDuration("SHUTDOWN_TIMEOUT", 10*time.Second),
		BodyLimit:          getInt("BODY_LIMIT_MB", 4) * 1024 * 1024,
		CORSAllowOrigins:   getEnv("CORS_ALLOW_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173,http://localhost:5174,http://127.0.0.1:5174"),
		RateLimitMax:       getInt("RATE_LIMIT_MAX", 100),
		RateLimitWindow:    getDuration("RATE_LIMIT_WINDOW", time.Minute),
		ClientDist:         getEnv("CLIENT_DIST", "./client/dist"),
		ServeClient:        getBool("SERVE_CLIENT", true),
		SessionTTL:         getDuration("SESSION_TTL", 30*24*time.Hour),
		GoogleClientID:     getEnv("GOOGLE_CLIENT_ID", ""),
		GoogleClientSecret: getEnv("GOOGLE_CLIENT_SECRET", ""),
		GoogleRedirectURL:  getEnv("GOOGLE_REDIRECT_URL", "http://localhost:8080/api/v1/auth/google/callback"),
		FrontendURL:        strings.TrimRight(getEnv("FRONTEND_URL", "http://localhost:3000"), "/"),
		KenariAPIKey:       getEnv("KENARI_API_KEY", ""),
		KenariBaseURL:      strings.TrimRight(getEnv("KENARI_BASE_URL", "https://kenari.id/v1"), "/"),
		KenariModel:        getEnv("KENARI_MODEL", "kenari-free"),
		SMTPHost:           getEnv("SMTP_HOST", ""),
		SMTPPort:           getEnv("SMTP_PORT", "587"),
		SMTPUser:           getEnv("SMTP_USER", ""),
		SMTPPass:           getEnv("SMTP_PASS", ""),
		SMTPFrom:           getEnv("SMTP_FROM", "BISA <hello@noreply.1only.my.id>"),
	}

	if _, err := strconv.Atoi(cfg.Port); err != nil {
		return nil, fmt.Errorf("invalid PORT %q: %w", cfg.Port, err)
	}

	return cfg, nil
}

// Addr returns the host:port the HTTP server listens on.
func (c *Config) Addr() string {
	return net.JoinHostPort(c.Host, c.Port)
}

// IsProduction reports whether the server runs with production settings.
func (c *Config) IsProduction() bool {
	return strings.EqualFold(c.Env, "production")
}

func getEnv(key, fallback string) string {
	if value := strings.TrimSpace(os.Getenv(key)); value != "" {
		return value
	}
	return fallback
}

func getInt(key string, fallback int) int {
	value := strings.TrimSpace(os.Getenv(key))
	if value == "" {
		return fallback
	}
	parsed, err := strconv.Atoi(value)
	if err != nil || parsed <= 0 {
		return fallback
	}
	return parsed
}

func getBool(key string, fallback bool) bool {
	value := strings.TrimSpace(os.Getenv(key))
	if value == "" {
		return fallback
	}
	parsed, err := strconv.ParseBool(value)
	if err != nil {
		return fallback
	}
	return parsed
}

func getDuration(key string, fallback time.Duration) time.Duration {
	value := strings.TrimSpace(os.Getenv(key))
	if value == "" {
		return fallback
	}
	// Accept Go durations ("10s", "1m") and plain seconds ("10").
	if parsed, err := time.ParseDuration(value); err == nil && parsed > 0 {
		return parsed
	}
	if seconds, err := strconv.Atoi(value); err == nil && seconds > 0 {
		return time.Duration(seconds) * time.Second
	}
	return fallback
}
