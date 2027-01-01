package service

import (
	"context"
	"errors"
	"testing"
	"time"

	"bisa/internal/model"
	"bisa/internal/repository"
)

type magicLinkFixture struct {
	svc        AuthService
	store      model.Store
	user       model.User
	magicLinks *repository.InMemoryMagicLinkRepository
}

func newMagicLinkFixture(t *testing.T) magicLinkFixture {
	t.Helper()
	ctx := context.Background()
	users := repository.NewInMemoryUserRepository()
	stores := repository.NewInMemoryStoreRepository()
	roles := repository.NewInMemoryRoleRepository()
	invites := repository.NewInMemoryInviteRepository()
	sessions := repository.NewInMemorySessionRepository()
	magicLinks := repository.NewInMemoryMagicLinkRepository()

	store, err := stores.Create(ctx, model.Store{Name: "Warung Bakso", Slug: "warung-bakso"})
	if err != nil {
		t.Fatalf("create store: %v", err)
	}
	if err := roles.EnsureSystemRoles(ctx, store.ID); err != nil {
		t.Fatalf("ensure roles: %v", err)
	}
	user, err := users.Create(ctx, store.ID, model.User{
		StoreID:  store.ID,
		Email:    "budi@example.com",
		Name:     "Budi",
		Role:     "owner",
		IsActive: true,
	})
	if err != nil {
		t.Fatalf("create user: %v", err)
	}
	ownerRole, ok, err := roles.FindByName(ctx, store.ID, "owner")
	if err != nil || !ok {
		t.Fatalf("find owner role: ok=%v err=%v", ok, err)
	}
	if err := roles.Assign(ctx, store.ID, user.ID, ownerRole.ID, user.ID); err != nil {
		t.Fatalf("assign role: %v", err)
	}

	verifications := repository.NewInMemoryEmailVerificationRepository()
	svc := NewAuthService(users, stores, roles, invites, sessions, magicLinks, verifications, time.Hour, GoogleOAuthConfig{})
	return magicLinkFixture{svc: svc, store: store, user: user, magicLinks: magicLinks}
}

func TestRequestMagicLinkForActiveAccount(t *testing.T) {
	f := newMagicLinkFixture(t)
	ctx := context.Background()

	token, found, err := f.svc.RequestMagicLink(ctx, "Budi@Example.com")
	if err != nil {
		t.Fatalf("request: %v", err)
	}
	if !found || token == "" {
		t.Fatalf("want token for active account, got found=%v token=%q", found, token)
	}

	result, err := f.svc.LoginWithMagicLink(ctx, token, "agent-test", "127.0.0.1")
	if err != nil {
		t.Fatalf("login: %v", err)
	}
	if result.Token == "" || result.User.Email != "budi@example.com" || result.Store.ID != f.store.ID {
		t.Fatalf("unexpected session: %+v", result)
	}
	if result.Role.Name != "owner" {
		t.Fatalf("want owner role, got %q", result.Role.Name)
	}

	// Token sekali pakai: pemakaian kedua ditolak.
	if _, err := f.svc.LoginWithMagicLink(ctx, token, "agent-test", "127.0.0.1"); !errors.Is(err, ErrMagicLinkUsed) {
		t.Fatalf("second login: want ErrMagicLinkUsed, got %v", err)
	}
}

func TestRequestMagicLinkUnknownEmail(t *testing.T) {
	f := newMagicLinkFixture(t)

	token, found, err := f.svc.RequestMagicLink(context.Background(), "tidak-ada@example.com")
	if err != nil {
		t.Fatalf("request: %v", err)
	}
	if found || token != "" {
		t.Fatalf("want no token for unknown email, got found=%v token=%q", found, token)
	}
}

func TestRequestMagicLinkInactiveAccount(t *testing.T) {
	ctx := context.Background()
	users := repository.NewInMemoryUserRepository()
	stores := repository.NewInMemoryStoreRepository()
	roles := repository.NewInMemoryRoleRepository()
	store, _ := stores.Create(ctx, model.Store{Name: "Toko", Slug: "toko"})
	_, err := users.Create(ctx, store.ID, model.User{
		StoreID:  store.ID,
		Email:    "nonaktif@example.com",
		Name:     "Nonaktif",
		Role:     "staff",
		IsActive: false,
	})
	if err != nil {
		t.Fatalf("create user: %v", err)
	}
	svc := NewAuthService(users, stores, roles, repository.NewInMemoryInviteRepository(), repository.NewInMemorySessionRepository(), repository.NewInMemoryMagicLinkRepository(), repository.NewInMemoryEmailVerificationRepository(), time.Hour, GoogleOAuthConfig{})

	token, found, err := svc.RequestMagicLink(ctx, "nonaktif@example.com")
	if err != nil {
		t.Fatalf("request: %v", err)
	}
	if found || token != "" {
		t.Fatalf("want no token for inactive account, got found=%v token=%q", found, token)
	}
}

func TestLoginWithMagicLinkRejectsUnknownToken(t *testing.T) {
	f := newMagicLinkFixture(t)

	if _, err := f.svc.LoginWithMagicLink(context.Background(), "tidak-dikenal", "agent-test", ""); !errors.Is(err, ErrInvalidToken) {
		t.Fatalf("want ErrInvalidToken, got %v", err)
	}
}

func TestLoginWithMagicLinkRejectsExpiredToken(t *testing.T) {
	f := newMagicLinkFixture(t)
	ctx := context.Background()
	if err := f.magicLinks.Create(ctx, "budi@example.com", "token-kedaluwarsa", time.Now().Add(-time.Minute)); err != nil {
		t.Fatalf("create token: %v", err)
	}

	if _, err := f.svc.LoginWithMagicLink(ctx, "token-kedaluwarsa", "agent-test", ""); !errors.Is(err, ErrMagicLinkExpired) {
		t.Fatalf("want ErrMagicLinkExpired, got %v", err)
	}
}
