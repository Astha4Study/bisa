package service

import (
	"context"
	"strings"
	"time"

	"bisa/internal/model"
	"bisa/internal/repository"
)

// verificationTTL is how long an email verification link stays valid.
const verificationTTL = 24 * time.Hour

func (s *authService) createVerificationToken(ctx context.Context, email string) (string, error) {
	token, err := repository.NewSessionToken()
	if err != nil {
		return "", err
	}
	if err := s.verifications.Create(ctx, normalizeEmail(email), token, s.clock().Add(verificationTTL)); err != nil {
		return "", err
	}
	return token, nil
}

// RequestEmailVerification issues a new verification token for an account that
// is still waiting for email verification. found is false when there is no
// pending account for the email.
func (s *authService) RequestEmailVerification(ctx context.Context, email string) (token string, found bool, err error) {
	email = normalizeEmail(email)
	if email == "" {
		return "", false, nil
	}
	matches, err := s.users.FindByEmailGlobal(ctx, email)
	if err != nil {
		return "", false, err
	}
	pendingUser := false
	for _, candidate := range matches {
		if !candidate.IsActive {
			hasPending, pendingErr := s.verifications.HasPending(ctx, email, s.clock())
			if pendingErr != nil {
				return "", false, pendingErr
			}
			if hasPending {
				pendingUser = true
				break
			}
		}
	}
	if !pendingUser {
		return "", false, nil
	}
	token, err = s.createVerificationToken(ctx, email)
	if err != nil {
		return "", false, err
	}
	return token, true, nil
}

// VerifyEmail consumes a verification token, activates the account, and starts
// a session.
func (s *authService) VerifyEmail(ctx context.Context, token, userAgent, ipAddress string) (SessionResult, error) {
	token = strings.TrimSpace(token)
	if token == "" {
		return SessionResult{}, ErrInvalidToken
	}
	email, reason, err := s.verifications.Consume(ctx, token, s.clock())
	if err != nil {
		return SessionResult{}, err
	}
	switch reason {
	case "":
	case repository.VerificationExpired:
		return SessionResult{}, ErrVerificationExpired
	case repository.VerificationUsed:
		return SessionResult{}, ErrVerificationUsed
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
		if !candidate.IsActive {
			user = candidate
			found = true
			break
		}
	}
	if !found {
		return SessionResult{}, ErrInvalidToken
	}

	user.IsActive = true
	user.UpdatedAt = s.clock()
	updated, ok, err := s.users.Update(ctx, user.StoreID, user)
	if err != nil {
		return SessionResult{}, err
	}
	if !ok {
		return SessionResult{}, ErrInvalidToken
	}
	return s.loginTokenUser(ctx, updated, userAgent, ipAddress)
}
