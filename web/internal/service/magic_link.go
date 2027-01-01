package service

import (
	"context"
	"strings"
	"time"

	"bisa/internal/model"
	"bisa/internal/repository"
)

// magicLinkTTL is how long an emailed login link stays valid.
const magicLinkTTL = 15 * time.Minute

// RequestMagicLink issues a single-use login token for an active account.
// found is false when the email has no active account; no token is stored then.
func (s *authService) RequestMagicLink(ctx context.Context, email string) (token string, found bool, err error) {
	email = normalizeEmail(email)
	if email == "" {
		return "", false, nil
	}
	matches, err := s.users.FindByEmailGlobal(ctx, email)
	if err != nil {
		return "", false, err
	}
	active := false
	for _, candidate := range matches {
		if candidate.IsActive {
			active = true
			break
		}
	}
	if !active {
		return "", false, nil
	}

	token, err = repository.NewSessionToken()
	if err != nil {
		return "", false, err
	}
	if err := s.magicLinks.Create(ctx, email, token, s.clock().Add(magicLinkTTL)); err != nil {
		return "", false, err
	}
	return token, true, nil
}

// LoginWithMagicLink consumes a login token and starts a new session.
func (s *authService) LoginWithMagicLink(ctx context.Context, token, userAgent, ipAddress string) (SessionResult, error) {
	token = strings.TrimSpace(token)
	if token == "" {
		return SessionResult{}, ErrInvalidToken
	}
	email, reason, err := s.magicLinks.Consume(ctx, token, s.clock())
	if err != nil {
		return SessionResult{}, err
	}
	switch reason {
	case "":
	case repository.MagicLinkExpired:
		return SessionResult{}, ErrMagicLinkExpired
	case repository.MagicLinkUsed:
		return SessionResult{}, ErrMagicLinkUsed
	default:
		return SessionResult{}, ErrInvalidToken
	}

	matches, err := s.users.FindByEmailGlobal(ctx, email)
	if err != nil {
		return SessionResult{}, err
	}
	var user model.User
	found := false
	for _, candidate := range matches {
		if candidate.IsActive {
			user = candidate
			found = true
			break
		}
	}
	if !found {
		return SessionResult{}, ErrInvalidToken
	}
	return s.loginTokenUser(ctx, user, userAgent, ipAddress)
}

// loginTokenUser starts a session for a user that already proved ownership of
// the email (magic link). Mirrors the Google login session shape.
func (s *authService) loginTokenUser(ctx context.Context, user model.User, userAgent, ipAddress string) (SessionResult, error) {
	user, err := s.pastikanAvatar(ctx, user)
	if err != nil {
		return SessionResult{}, err
	}
	store, found, err := s.stores.FindByID(ctx, user.StoreID)
	if err != nil {
		return SessionResult{}, err
	}
	if !found {
		return SessionResult{}, repository.ErrStoreNotFound
	}
	role, hasRole, err := s.roles.FindUserRole(ctx, user.StoreID, user.ID)
	if err != nil {
		return SessionResult{}, err
	}
	session, err := s.startSession(ctx, user, userAgent, ipAddress)
	if err != nil {
		return SessionResult{}, err
	}
	result := sessionResult(session.token, session.session, user, store, role)
	if !hasRole {
		request, found, err := s.invites.FindJoinRequestByUser(ctx, user.StoreID, user.ID)
		if err != nil {
			return SessionResult{}, err
		}
		if found {
			result.JoinStatus = request.Status
		}
	}
	return result, nil
}
