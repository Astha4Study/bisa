package service

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"

	"golang.org/x/crypto/bcrypt"

	"bisa/internal/model"
	"bisa/internal/repository"
)

var ErrGoogleAuth = errors.New("google authentication failed")

var googleHTTPClient = &http.Client{Timeout: 10 * time.Second}

type googleUserInfo struct {
	Email         string `json:"email"`
	EmailVerified bool   `json:"email_verified"`
	Name          string `json:"name"`
}

type googleTokenResponse struct {
	AccessToken      string `json:"access_token"`
	Error            string `json:"error"`
	ErrorDescription string `json:"error_description"`
}

func (s *authService) GoogleLogin(ctx context.Context, code, inviteCode string) (SessionResult, error) {
	if code == "" {
		return SessionResult{}, ErrGoogleAuth
	}
	accessToken, err := s.exchangeGoogleCode(ctx, code)
	if err != nil {
		return SessionResult{}, err
	}
	info, err := fetchGoogleUser(ctx, accessToken)
	if err != nil {
		return SessionResult{}, err
	}
	if !info.EmailVerified {
		return SessionResult{}, ErrGoogleAuth
	}
	email := normalizeEmail(info.Email)
	if email == "" {
		return SessionResult{}, ErrGoogleAuth
	}

	if strings.TrimSpace(inviteCode) != "" {
		return s.registerGoogleStaff(ctx, email, info.Name, inviteCode)
	}

	matches, err := s.users.FindByEmailGlobal(ctx, email)
	if err != nil {
		return SessionResult{}, err
	}
	if len(matches) > 0 {
		return s.loginGoogleUser(ctx, matches[0])
	}

	return s.registerGoogleUser(ctx, email, info.Name)
}

func (s *authService) registerGoogleStaff(ctx context.Context, email, name, inviteCode string) (SessionResult, error) {
	code := strings.TrimSpace(inviteCode)
	now := s.clock()
	invite, found, err := s.invites.FindByCode(ctx, code)
	if err != nil {
		return SessionResult{}, err
	}
	if !found || !invite.Active(now) {
		return SessionResult{}, ErrInviteCodeInvalid
	}
	if invite.Email != "" && !strings.EqualFold(invite.Email, email) {
		return SessionResult{}, ErrInviteEmailMismatch
	}
	registered, err := s.emailRegistered(ctx, email)
	if err != nil {
		return SessionResult{}, err
	}
	if registered {
		return SessionResult{}, ErrEmailTaken
	}
	store, found, err := s.stores.FindByID(ctx, invite.StoreID)
	if err != nil {
		return SessionResult{}, err
	}
	if !found {
		return SessionResult{}, repository.ErrStoreNotFound
	}
	if name = strings.TrimSpace(name); name == "" {
		name = strings.Split(email, "@")[0]
	}

	user, request, err := s.invites.RequestStaffJoin(ctx, code, email, model.User{
		StoreID:      invite.StoreID,
		Email:        email,
		PasswordHash: "",
		Name:         name,
		Avatar:       pilihAvatarAcak(),
		Role:         "pending",
		IsActive:     true,
		CreatedAt:    now,
		UpdatedAt:    now,
	})
	if errors.Is(err, repository.ErrDuplicateEmail) {
		return SessionResult{}, ErrEmailTaken
	}
	if errors.Is(err, repository.ErrInviteEmailMismatch) {
		return SessionResult{}, ErrInviteEmailMismatch
	}
	if errors.Is(err, repository.ErrInviteInactive) || errors.Is(err, repository.ErrInviteNotFound) {
		return SessionResult{}, ErrInviteCodeInvalid
	}
	if err != nil {
		return SessionResult{}, err
	}

	session, err := s.startSession(ctx, user, "google-oauth", "")
	if err != nil {
		return SessionResult{}, err
	}
	result := sessionResult(session.token, session.session, user, store, model.Role{})
	result.JoinStatus = request.Status
	return result, nil
}

func (s *authService) loginGoogleUser(ctx context.Context, user model.User) (SessionResult, error) {
	if !user.IsActive {
		return SessionResult{}, ErrInvalidCredentials
	}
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
	session, err := s.startSession(ctx, user, "google-oauth", "")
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

func (s *authService) registerGoogleUser(ctx context.Context, email, name string) (SessionResult, error) {
	name = strings.TrimSpace(name)
	if name == "" {
		name = strings.Split(email, "@")[0]
	}
	now := s.clock()
	store := model.Store{Plan: "free"}
	store.Slug = s.uniqueSlug(ctx, store.Name)
	store, err := s.stores.Create(ctx, store)
	if err != nil {
		return SessionResult{}, err
	}
	if err := s.roles.EnsureSystemRoles(ctx, store.ID); err != nil {
		return SessionResult{}, err
	}

	pin, err := s.generateUniquePIN(ctx)
	if err != nil {
		return SessionResult{}, err
	}
	pinHash, err := bcrypt.GenerateFromPassword([]byte(pin), bcrypt.DefaultCost)
	if err != nil {
		return SessionResult{}, err
	}

	user, err := s.users.Create(ctx, store.ID, model.User{
		StoreID:         store.ID,
		Email:           email,
		PasswordHash:    "",
		Name:            name,
		Avatar:          pilihAvatarAcak(),
		Role:            "owner",
		ApprovalPinHash: string(pinHash),
		IsActive:        true,
		CreatedAt:       now,
		UpdatedAt:       now,
	})
	if err != nil {
		return SessionResult{}, err
	}

	role, ok, err := s.roles.FindByName(ctx, store.ID, "owner")
	if err != nil {
		return SessionResult{}, err
	}
	if !ok {
		return SessionResult{}, ErrInvalidRole
	}
	if err := s.roles.Assign(ctx, store.ID, user.ID, role.ID, user.ID); err != nil {
		return SessionResult{}, err
	}

	session, err := s.startSession(ctx, user, "google-oauth", "")
	if err != nil {
		return SessionResult{}, err
	}
	result := sessionResult(session.token, session.session, user, store, role)
	result.ApprovalPIN = pin
	return result, nil
}

func (s *authService) exchangeGoogleCode(ctx context.Context, code string) (string, error) {
	form := url.Values{}
	form.Set("code", code)
	form.Set("client_id", s.google.ClientID)
	form.Set("client_secret", s.google.ClientSecret)
	form.Set("redirect_uri", s.google.RedirectURL)
	form.Set("grant_type", "authorization_code")

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, "https://oauth2.googleapis.com/token", strings.NewReader(form.Encode()))
	if err != nil {
		return "", err
	}
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")

	resp, err := googleHTTPClient.Do(req)
	if err != nil {
		return "", fmt.Errorf("%w: %v", ErrGoogleAuth, err)
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	if err != nil {
		return "", err
	}
	var payload googleTokenResponse
	if err := json.Unmarshal(body, &payload); err != nil {
		return "", ErrGoogleAuth
	}
	if resp.StatusCode != http.StatusOK || payload.AccessToken == "" {
		return "", fmt.Errorf("%w: %s", ErrGoogleAuth, payload.ErrorDescription)
	}
	return payload.AccessToken, nil
}

func fetchGoogleUser(ctx context.Context, accessToken string) (googleUserInfo, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, "https://www.googleapis.com/oauth2/v3/userinfo", nil)
	if err != nil {
		return googleUserInfo{}, err
	}
	req.Header.Set("Authorization", "Bearer "+accessToken)

	resp, err := googleHTTPClient.Do(req)
	if err != nil {
		return googleUserInfo{}, fmt.Errorf("%w: %v", ErrGoogleAuth, err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return googleUserInfo{}, ErrGoogleAuth
	}
	var info googleUserInfo
	if err := json.NewDecoder(io.LimitReader(resp.Body, 1<<20)).Decode(&info); err != nil {
		return googleUserInfo{}, ErrGoogleAuth
	}
	return info, nil
}
