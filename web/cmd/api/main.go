package main

import (
	"context"
	"log"
	"os"
	"os/signal"
	"syscall"

	"bisa/internal/config"
	"bisa/internal/router"
)

func main() {
	cfg, err := config.Load()
	if err != nil {
		log.Fatalf("load config: %v", err)
	}

	app := router.New(cfg)

	// Listen in the background so main can wait for shutdown signals.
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
			log.Fatalf("server error: %v", err)
		}
	case sig := <-quit:
		log.Printf("signal %s received, shutting down gracefully...", sig)
	}

	ctx, cancel := context.WithTimeout(context.Background(), cfg.ShutdownTimeout)
	defer cancel()

	if err := app.ShutdownWithContext(ctx); err != nil {
		log.Printf("graceful shutdown failed: %v", err)
	}
	log.Println("server stopped")
}
