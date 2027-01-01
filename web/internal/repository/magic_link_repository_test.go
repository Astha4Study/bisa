package repository

import (
	"context"
	"testing"
	"time"
)

func TestMagicLinkConsumeValidToken(t *testing.T) {
	repo := NewInMemoryMagicLinkRepository()
	now := time.Now()
	if err := repo.Create(context.Background(), "budi@example.com", "token-valid", now.Add(15*time.Minute)); err != nil {
		t.Fatalf("create: %v", err)
	}

	email, reason, err := repo.Consume(context.Background(), "token-valid", now)
	if err != nil {
		t.Fatalf("consume: %v", err)
	}
	if reason != "" || email != "budi@example.com" {
		t.Fatalf("want email budi@example.com and no reason, got email=%q reason=%q", email, reason)
	}
}

func TestMagicLinkConsumeSingleUse(t *testing.T) {
	repo := NewInMemoryMagicLinkRepository()
	now := time.Now()
	if err := repo.Create(context.Background(), "budi@example.com", "token-once", now.Add(15*time.Minute)); err != nil {
		t.Fatalf("create: %v", err)
	}
	if _, reason, _ := repo.Consume(context.Background(), "token-once", now); reason != "" {
		t.Fatalf("first consume: want success, got reason %q", reason)
	}

	email, reason, err := repo.Consume(context.Background(), "token-once", now.Add(time.Minute))
	if err != nil {
		t.Fatalf("second consume: %v", err)
	}
	if reason != MagicLinkUsed || email != "" {
		t.Fatalf("second consume: want reason %q, got reason=%q email=%q", MagicLinkUsed, reason, email)
	}
}

func TestMagicLinkConsumeExpiredToken(t *testing.T) {
	repo := NewInMemoryMagicLinkRepository()
	now := time.Now()
	if err := repo.Create(context.Background(), "budi@example.com", "token-expired", now.Add(15*time.Minute)); err != nil {
		t.Fatalf("create: %v", err)
	}

	email, reason, err := repo.Consume(context.Background(), "token-expired", now.Add(16*time.Minute))
	if err != nil {
		t.Fatalf("consume: %v", err)
	}
	if reason != MagicLinkExpired || email != "" {
		t.Fatalf("want reason %q, got reason=%q email=%q", MagicLinkExpired, reason, email)
	}
}

func TestMagicLinkConsumeUnknownToken(t *testing.T) {
	repo := NewInMemoryMagicLinkRepository()

	email, reason, err := repo.Consume(context.Background(), "token-unknown", time.Now())
	if err != nil {
		t.Fatalf("consume: %v", err)
	}
	if reason != MagicLinkInvalid || email != "" {
		t.Fatalf("want reason %q, got reason=%q email=%q", MagicLinkInvalid, reason, email)
	}
}
