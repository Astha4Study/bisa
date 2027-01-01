package service

import (
	"context"
	"errors"
	"testing"
	"time"

	"bisa/internal/model"
	"bisa/internal/repository"
)

type verificationFixture struct {
	svc           AuthService
	store         model.Store
	verifications *repository.InMemoryEmailVerificationRepository
}

func newVerificationFixture(t *testing.T) verificationFixture {
	t.Helper()
	ctx := context.Background()
	users := repository.NewInMemoryUserRepository()
	stores := repository.NewInMemoryStoreRepository()
	roles := repository.NewInMemoryRoleRepository()
	invites := repository.NewInMemoryInviteRepository()
	sessions := repository.NewInMemorySessionRepository()
	magicLinks := repository.NewInMemoryMagicLinkRepository()
	verifications := repository.NewInMemoryEmailVerificationRepository()

	store, err := stores.Create(ctx, model.Store{Name: "Warung Bakso", Slug: "warung-bakso"})
	if err != nil {
		t.Fatalf("create store: %v", err)
	}
	if err := roles.EnsureSystemRoles(ctx, store.ID); err != nil {
		t.Fatalf("ensure roles: %v", err)
	}
	svc := NewAuthService(users, stores, roles, invites, sessions, magicLinks, verifications, time.Hour, GoogleOAuthConfig{})
	return verificationFixture{svc: svc, store: store, verifications: verifications}
}

func registerOwnerForTest(t *testing.T, f verificationFixture, email string) SessionResult {
	t.Helper()
	result, err := f.svc.Register(context.Background(), RegisterInput{
		Name:         "Budi Santoso",
		Email:        email,
		Password:     "bisa-test-password",
		Role:         "owner",
		BusinessName: "Warung Bakso Berkah",
		ApprovalPIN:  "1234",
	})
	if err != nil {
		t.Fatalf("register: %v", err)
	}
	return result
}

func TestRegisterOwnerNeedsEmailVerification(t *testing.T) {
	f := newVerificationFixture(t)
	ctx := context.Background()

	result := registerOwnerForTest(t, f, "budi@example.com")
	if result.Token != "" {
		t.Fatalf("register: want no session before verification, got token %q", result.Token)
	}
	if result.VerifyToken == "" {
		t.Fatal("register: want verification token")
	}
	if result.User.IsActive {
		t.Fatal("register: user must stay inactive until verified")
	}

	if _, err := f.svc.Login(ctx, LoginInput{Email: "budi@example.com", Password: "bisa-test-password"}); !errors.Is(err, ErrEmailNotVerified) {
		t.Fatalf("login before verify: want ErrEmailNotVerified, got %v", err)
	}

	session, err := f.svc.VerifyEmail(ctx, result.VerifyToken, "agent-test", "127.0.0.1")
	if err != nil {
		t.Fatalf("verify email: %v", err)
	}
	if session.Token == "" || !session.User.IsActive || session.Store.ID != session.User.StoreID || session.Store.ID == f.store.ID {
		t.Fatalf("unexpected session after verify: %+v", session)
	}
	if session.Role.Name != "owner" {
		t.Fatalf("want owner role, got %q", session.Role.Name)
	}

	// Setelah aktif, login biasa berhasil dan token verifikasi tidak bisa dipakai lagi.
	if _, err := f.svc.Login(ctx, LoginInput{Email: "budi@example.com", Password: "bisa-test-password"}); err != nil {
		t.Fatalf("login after verify: %v", err)
	}
	if _, err := f.svc.VerifyEmail(ctx, result.VerifyToken, "agent-test", ""); !errors.Is(err, ErrVerificationUsed) {
		t.Fatalf("reuse token: want ErrVerificationUsed, got %v", err)
	}
}

func TestVerifyEmailTokenErrors(t *testing.T) {
	f := newVerificationFixture(t)
	ctx := context.Background()
	registerOwnerForTest(t, f, "budi@example.com")

	if _, err := f.svc.VerifyEmail(ctx, "token-unknown", "agent-test", ""); !errors.Is(err, ErrInvalidToken) {
		t.Fatalf("unknown token: want ErrInvalidToken, got %v", err)
	}
	if _, err := f.svc.VerifyEmail(ctx, "", "agent-test", ""); !errors.Is(err, ErrInvalidToken) {
		t.Fatalf("empty token: want ErrInvalidToken, got %v", err)
	}

	if err := f.verifications.Create(ctx, "budi@example.com", "token-expired", time.Now().Add(-time.Minute)); err != nil {
		t.Fatalf("create expired token: %v", err)
	}
	if _, err := f.svc.VerifyEmail(ctx, "token-expired", "agent-test", ""); !errors.Is(err, ErrVerificationExpired) {
		t.Fatalf("expired token: want ErrVerificationExpired, got %v", err)
	}
}

func TestRequestEmailVerification(t *testing.T) {
	f := newVerificationFixture(t)
	ctx := context.Background()
	registerOwnerForTest(t, f, "budi@example.com")

	token, found, err := f.svc.RequestEmailVerification(ctx, "Budi@Example.com")
	if err != nil {
		t.Fatalf("request: %v", err)
	}
	if !found || token == "" {
		t.Fatalf("want new token for pending account, got found=%v token=%q", found, token)
	}
	if _, err := f.svc.VerifyEmail(ctx, token, "agent-test", ""); err != nil {
		t.Fatalf("verify with resent token: %v", err)
	}

	// Akun sudah aktif: tidak ada tautan baru yang dibuat (tanpa membocorkan status).
	if token, found, err = f.svc.RequestEmailVerification(ctx, "budi@example.com"); err != nil || found || token != "" {
		t.Fatalf("active account: want found=false, got found=%v token=%q err=%v", found, token, err)
	}
	if token, found, err = f.svc.RequestEmailVerification(ctx, "tidak-ada@example.com"); err != nil || found || token != "" {
		t.Fatalf("unknown email: want found=false, got found=%v token=%q err=%v", found, token, err)
	}
}
