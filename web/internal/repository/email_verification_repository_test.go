package repository

import (
	"context"
	"testing"
	"time"
)

func TestVerificationConsumeValidToken(t *testing.T) {
	repo := NewInMemoryEmailVerificationRepository()
	now := time.Now()
	if err := repo.Create(context.Background(), "budi@example.com", "v-valid", now.Add(24*time.Hour)); err != nil {
		t.Fatalf("create: %v", err)
	}

	email, reason, err := repo.Consume(context.Background(), "v-valid", now)
	if err != nil {
		t.Fatalf("consume: %v", err)
	}
	if reason != "" || email != "budi@example.com" {
		t.Fatalf("want email budi@example.com and no reason, got email=%q reason=%q", email, reason)
	}
}

func TestVerificationConsumeSingleUse(t *testing.T) {
	repo := NewInMemoryEmailVerificationRepository()
	now := time.Now()
	if err := repo.Create(context.Background(), "budi@example.com", "v-once", now.Add(24*time.Hour)); err != nil {
		t.Fatalf("create: %v", err)
	}
	if _, reason, _ := repo.Consume(context.Background(), "v-once", now); reason != "" {
		t.Fatalf("first consume: want success, got reason %q", reason)
	}

	email, reason, err := repo.Consume(context.Background(), "v-once", now.Add(time.Minute))
	if err != nil {
		t.Fatalf("second consume: %v", err)
	}
	if reason != VerificationUsed || email != "" {
		t.Fatalf("second consume: want reason %q, got reason=%q email=%q", VerificationUsed, reason, email)
	}
}

func TestVerificationConsumeExpiredToken(t *testing.T) {
	repo := NewInMemoryEmailVerificationRepository()
	now := time.Now()
	if err := repo.Create(context.Background(), "budi@example.com", "v-expired", now.Add(24*time.Hour)); err != nil {
		t.Fatalf("create: %v", err)
	}

	email, reason, err := repo.Consume(context.Background(), "v-expired", now.Add(25*time.Hour))
	if err != nil {
		t.Fatalf("consume: %v", err)
	}
	if reason != VerificationExpired || email != "" {
		t.Fatalf("want reason %q, got reason=%q email=%q", VerificationExpired, reason, email)
	}
}

func TestVerificationConsumeUnknownToken(t *testing.T) {
	repo := NewInMemoryEmailVerificationRepository()

	email, reason, err := repo.Consume(context.Background(), "v-unknown", time.Now())
	if err != nil {
		t.Fatalf("consume: %v", err)
	}
	if reason != VerificationInvalid || email != "" {
		t.Fatalf("want reason %q, got reason=%q email=%q", VerificationInvalid, reason, email)
	}
}

func TestVerificationHasPending(t *testing.T) {
	repo := NewInMemoryEmailVerificationRepository()
	now := time.Now()
	if err := repo.Create(context.Background(), "budi@example.com", "v-pending", now.Add(24*time.Hour)); err != nil {
		t.Fatalf("create: %v", err)
	}

	pending, err := repo.HasPending(context.Background(), "BUDI@example.com", now)
	if err != nil || !pending {
		t.Fatalf("want pending true, got %v (err=%v)", pending, err)
	}
	if _, reason, _ := repo.Consume(context.Background(), "v-pending", now); reason != "" {
		t.Fatalf("consume pending token: want success, got reason %q", reason)
	}
	pending, err = repo.HasPending(context.Background(), "budi@example.com", now.Add(time.Hour))
	if err != nil {
		t.Fatalf("has pending after consume: %v", err)
	}
	if pending {
		t.Fatal("want pending false after consume")
	}
}
