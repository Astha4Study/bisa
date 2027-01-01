package service

import (
	"context"
	"crypto/rand"
	"errors"
	"fmt"
	"math/big"
	"regexp"
	"strconv"
	"strings"
	"time"

	"golang.org/x/crypto/bcrypt"

	"bisa/internal/model"
	"bisa/internal/repository"
)

var (
	ErrInvalidRole         = errors.New("role must be one of: owner, staff")
	ErrInvalidPIN          = errors.New("approval pin must contain 4 to 6 digits")
	ErrInviteCodeNeeded    = errors.New("staff registration requires an invite code")
	ErrInviteCodeInvalid   = errors.New("invite code is invalid, expired, or already used")
	ErrInviteEmailMismatch = errors.New("email does not match the invitation")
	ErrInvalidToken        = errors.New("invalid or expired token")
	ErrMagicLinkExpired    = errors.New("magic link has expired")
	ErrMagicLinkUsed       = errors.New("magic link has already been used")
	ErrEmailNotVerified    = errors.New("email is not verified yet")
	ErrVerificationExpired = errors.New("email verification link has expired")
	ErrVerificationUsed    = errors.New("email verification link has already been used")
	ErrInvalidCredentials  = errors.New("email or password is incorrect")
	ErrStoreRequired       = errors.New("email is used in more than one workspace; specify store_slug")
)

// RegisterInput is the payload for creating an account and workspace.
type RegisterInput struct {
	Name         string
	Email        string
	Password     string
	Role         string
	BusinessName string
	ApprovalPIN  string
	InviteCode   string
	UserAgent    string
	IPAddress    string
}

// LoginInput is the payload for creating a session for an existing account.
type LoginInput struct {
	Email     string
	Password  string
	StoreSlug string
	UserAgent string
	IPAddress string
}

// Principal is the authenticated caller resolved from a bearer token.
type Principal struct {
	SessionID string
	User      model.User
	Store     model.Store
	Role      model.Role
}

// HasPermission reports whether the principal's role grants permission.
func (p Principal) HasPermission(permission string) bool {
	for _, key := range p.Role.Permissions {
		if key == permission {
			return true
		}
	}
	return false
}

// SessionResult is returned by register and login: the bearer token plus the
// account context the client needs to render the workspace.
type SessionResult struct {
	Token       string        `json:"token"`
	// VerifyToken is the raw email verification token. It is only set for a
	// new owner registration and is never serialized to the client.
	VerifyToken string        `json:"-"`
	ApprovalPIN string        `json:"approval_pin,omitempty"`
	ExpiresAt   time.Time     `json:"expires_at"`
	User        model.User    `json:"user"`
	Store       model.Store   `json:"store"`
	Role        model.Role    `json:"role"`
	Workspace   WorkspaceInfo `json:"workspace"`
	JoinStatus  string        `json:"join_status,omitempty"`
}

// WorkspaceInfo is a convenience subset for the client shell.
type WorkspaceInfo struct {
	ID       string `json:"id"`
	Name     string `json:"name"`
	Slug     string `json:"slug"`
	RoleName string `json:"role_name"`
	IsSystem bool   `json:"is_system"`
	Plan     string `json:"plan"`
}

func sessionResult(token string, session model.Session, user model.User, store model.Store, role model.Role) SessionResult {
	return SessionResult{
		Token:     token,
		ExpiresAt: session.ExpiresAt,
		User:      user,
		Store:     store,
		Role:      role,
		Workspace: WorkspaceInfo{
			ID:       store.ID,
			Name:     store.Name,
			Slug:     store.Slug,
			RoleName: role.Name,
			IsSystem: role.IsSystem,
			Plan:     store.Plan,
		},
	}
}

// AuthService handles registration, login, and bearer-token authentication.
type AuthService interface {
	Register(ctx context.Context, input RegisterInput) (SessionResult, error)
	Login(ctx context.Context, input LoginInput) (SessionResult, error)
	GoogleLogin(ctx context.Context, code, inviteCode string) (SessionResult, error)
	RequestMagicLink(ctx context.Context, email string) (token string, found bool, err error)
	LoginWithMagicLink(ctx context.Context, token, userAgent, ipAddress string) (SessionResult, error)
	RequestEmailVerification(ctx context.Context, email string) (token string, found bool, err error)
	VerifyEmail(ctx context.Context, token, userAgent, ipAddress string) (SessionResult, error)
	JoinRequestStatus(ctx context.Context, storeID, userID string) (string, error)
	ListJoinRequests(ctx context.Context, storeID string) ([]model.StoreJoinRequest, error)
	ReviewJoinRequest(ctx context.Context, storeID, requestID, reviewerID string, approve bool, note string) (model.StoreJoinRequest, bool, error)
	Authenticate(ctx context.Context, token string) (Principal, error)
	Logout(ctx context.Context, sessionID string) error
	ListDevices(ctx context.Context, principal Principal) ([]model.Session, error)
	RegisterDevice(ctx context.Context, sessionID, name, kind string) error
	RevokeDevice(ctx context.Context, principal Principal, sessionID string) error
}

// GoogleOAuthConfig holds Google OAuth client settings.
type GoogleOAuthConfig struct {
	ClientID     string
	ClientSecret string
	RedirectURL  string
}

type authService struct {
	users      repository.UserRepository
	stores     repository.StoreRepository
	roles      repository.RoleRepository
	invites    repository.InviteRepository
	sessions      repository.SessionRepository
	magicLinks    repository.MagicLinkRepository
	verifications repository.EmailVerificationRepository
	sessionTTL time.Duration
	google     GoogleOAuthConfig
	clock      func() time.Time
}

func NewAuthService(
	users repository.UserRepository,
	stores repository.StoreRepository,
	roles repository.RoleRepository,
	invites repository.InviteRepository,
	sessions repository.SessionRepository,
	magicLinks repository.MagicLinkRepository,
	verifications repository.EmailVerificationRepository,
	sessionTTL time.Duration,
	google GoogleOAuthConfig,
) AuthService {
	if sessionTTL <= 0 {
		sessionTTL = 30 * 24 * time.Hour
	}
	return &authService{
		users:      users,
		stores:     stores,
		roles:      roles,
		invites:    invites,
		sessions:      sessions,
		magicLinks:    magicLinks,
		verifications: verifications,
		sessionTTL: sessionTTL,
		google:     google,
		clock:      time.Now,
	}
}

var pinPattern = regexp.MustCompile(`^[0-9]{4,6}$`)

// generateUniquePIN picks a random 6-digit approval PIN that does not match any
// existing user's PIN hash anywhere in the system.
func (s *authService) generateUniquePIN(ctx context.Context) (string, error) {
	hashes, err := s.users.ListApprovalPINHashes(ctx)
	if err != nil {
		return "", err
	}
	for attempt := 0; attempt < 200; attempt++ {
		n, err := rand.Int(rand.Reader, big.NewInt(900000))
		if err != nil {
			return "", err
		}
		candidate := fmt.Sprintf("%06d", n.Int64()+100000)
		unique := true
		for _, hash := range hashes {
			if hash != "" && bcrypt.CompareHashAndPassword([]byte(hash), []byte(candidate)) == nil {
				unique = false
				break
			}
		}
		if unique {
			return candidate, nil
		}
	}
	return "", errors.New("failed to generate a unique approval pin")
}

func (s *authService) Register(ctx context.Context, input RegisterInput) (SessionResult, error) {
	role := strings.ToLower(strings.TrimSpace(input.Role))
	if role == "" {
		role = "owner"
	}
	// Pendaftaran mandiri hanya boleh owner atau staff; superadmin tidak
	// boleh dibuat lewat register publik.
	if role != "owner" && role != "staff" {
		return SessionResult{}, ErrInvalidRole
	}

	passwordHash, err := hashPassword(input.Password)
	if err != nil {
		return SessionResult{}, err
	}

	pin := strings.TrimSpace(input.ApprovalPIN)
	if pin == "" {
		pin, err = s.generateUniquePIN(ctx)
		if err != nil {
			return SessionResult{}, err
		}
	} else if !pinPattern.MatchString(pin) {
		return SessionResult{}, ErrInvalidPIN
	}
	pinHashBytes, err := bcrypt.GenerateFromPassword([]byte(pin), bcrypt.DefaultCost)
	if err != nil {
		return SessionResult{}, err
	}
	pinHash := string(pinHashBytes)

	now := s.clock()
	email := normalizeEmail(input.Email)
	if role == "staff" {
		return s.registerStaff(ctx, input, email, passwordHash, pinHash)
	}

	registered, err := s.emailRegistered(ctx, email)
	if err != nil {
		return SessionResult{}, err
	}
	if registered {
		return SessionResult{}, ErrEmailTaken
	}

	store := model.Store{Name: strings.TrimSpace(input.BusinessName), Plan: "free"}
	store.Slug = s.uniqueSlug(ctx, store.Name)
	store, err = s.stores.Create(ctx, store)
	if err != nil {
		return SessionResult{}, err
	}

	if err := s.roles.EnsureSystemRoles(ctx, store.ID); err != nil {
		return SessionResult{}, err
	}

	created, err := s.users.Create(ctx, store.ID, model.User{
		StoreID:         store.ID,
		Email:           email,
		PasswordHash:    passwordHash,
		Name:            strings.TrimSpace(input.Name),
		Avatar:          pilihAvatarAcak(),
		Role:            role,
		ApprovalPinHash: pinHash,
		IsActive:        false, // Aktif setelah email diverifikasi.
		CreatedAt:       now,
		UpdatedAt:       now,
	})
	if errors.Is(err, repository.ErrDuplicateEmail) {
		return SessionResult{}, ErrEmailTaken
	}
	if err != nil {
		return SessionResult{}, err
	}

	roleModel, ok, err := s.roles.FindByName(ctx, store.ID, role)
	if err != nil {
		return SessionResult{}, err
	}
	if !ok {
		return SessionResult{}, ErrInvalidRole
	}
	if err := s.roles.Assign(ctx, store.ID, created.ID, roleModel.ID, created.ID); err != nil {
		return SessionResult{}, err
	}

	verifyToken, err := s.createVerificationToken(ctx, email)
	if err != nil {
		return SessionResult{}, err
	}
	result := sessionResult("", model.Session{}, created, store, roleModel)
	result.VerifyToken = verifyToken
	return result, nil
}

func (s *authService) registerStaff(ctx context.Context, input RegisterInput, email, passwordHash, pinHash string) (SessionResult, error) {
	code := strings.TrimSpace(input.InviteCode)
	if code == "" {
		return SessionResult{}, ErrInviteCodeNeeded
	}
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
	user, request, err := s.invites.RequestStaffJoin(ctx, code, email, model.User{
		StoreID:         invite.StoreID,
		Email:           email,
		PasswordHash:    passwordHash,
		Name:            strings.TrimSpace(input.Name),
		Avatar:          pilihAvatarAcak(),
		Role:            "pending",
		ApprovalPinHash: pinHash,
		IsActive:        true,
		CreatedAt:       now,
		UpdatedAt:       now,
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

	session, err := s.startSession(ctx, user, input.UserAgent, input.IPAddress)
	if err != nil {
		return SessionResult{}, err
	}
	result := sessionResult(session.token, session.session, user, store, model.Role{})
	result.JoinStatus = request.Status
	return result, nil
}

type startedSession struct {
	token   string
	session model.Session
}

func (s *authService) startSession(ctx context.Context, user model.User, userAgent, ipAddress string) (startedSession, error) {
	now := s.clock()
	token, session, err := s.sessions.Create(ctx, model.Session{
		StoreID:   user.StoreID,
		UserID:    user.ID,
		UserAgent: truncate(userAgent, 255),
		IPAddress: strings.TrimSpace(ipAddress),
		ExpiresAt: now.Add(s.sessionTTL),
		CreatedAt: now,
	})
	if err != nil {
		return startedSession{}, err
	}
	return startedSession{token: token, session: session}, nil
}

func (s *authService) Login(ctx context.Context, input LoginInput) (SessionResult, error) {
	email := normalizeEmail(input.Email)
	matches, err := s.users.FindByEmailGlobal(ctx, email)
	if err != nil {
		return SessionResult{}, err
	}
	if len(matches) == 0 {
		return SessionResult{}, ErrInvalidCredentials
	}

	user, err := s.selectLoginUser(ctx, matches, strings.TrimSpace(input.StoreSlug))
	if err != nil {
		return SessionResult{}, err
	}
	if err := bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte(input.Password)); err != nil {
		return SessionResult{}, ErrInvalidCredentials
	}
	if !user.IsActive {
		pending, pendingErr := s.verifications.HasPending(ctx, user.Email, s.clock())
		if pendingErr != nil {
			return SessionResult{}, pendingErr
		}
		if pending {
			return SessionResult{}, ErrEmailNotVerified
		}
		return SessionResult{}, ErrInvalidCredentials
	}
	user, err = s.pastikanAvatar(ctx, user)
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

	session, err := s.startSession(ctx, user, input.UserAgent, input.IPAddress)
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

func (s *authService) pastikanAvatar(ctx context.Context, user model.User) (model.User, error) {
	if user.Avatar != "" {
		return user, nil
	}
	user.Avatar = pilihAvatarAcak()
	user.UpdatedAt = s.clock()
	updated, ok, err := s.users.Update(ctx, user.StoreID, user)
	if err != nil {
		return model.User{}, err
	}
	if !ok {
		return model.User{}, ErrUserNotFound
	}
	return updated, nil
}

func (s *authService) JoinRequestStatus(ctx context.Context, storeID, userID string) (string, error) {
	request, found, err := s.invites.FindJoinRequestByUser(ctx, storeID, userID)
	if err != nil {
		return "", err
	}
	if !found {
		return "", nil
	}
	return request.Status, nil
}

func (s *authService) ListJoinRequests(ctx context.Context, storeID string) ([]model.StoreJoinRequest, error) {
	return s.invites.ListPendingJoinRequests(ctx, storeID)
}

func (s *authService) ReviewJoinRequest(ctx context.Context, storeID, requestID, reviewerID string, approve bool, note string) (model.StoreJoinRequest, bool, error) {
	roleID := ""
	if approve {
		if err := s.roles.EnsureSystemRoles(ctx, storeID); err != nil {
			return model.StoreJoinRequest{}, false, err
		}
		staffRole, found, err := s.roles.FindByName(ctx, storeID, "staff")
		if err != nil {
			return model.StoreJoinRequest{}, false, err
		}
		if !found {
			return model.StoreJoinRequest{}, false, ErrInvalidRole
		}
		roleID = staffRole.ID
	}
	return s.invites.ReviewJoinRequest(ctx, storeID, requestID, reviewerID, roleID, approve, note)
}

func (s *authService) selectLoginUser(ctx context.Context, matches []model.User, storeSlug string) (model.User, error) {
	if len(matches) == 1 && storeSlug == "" {
		return matches[0], nil
	}
	if storeSlug == "" {
		return model.User{}, ErrStoreRequired
	}
	for _, candidate := range matches {
		store, found, err := s.stores.FindByID(ctx, candidate.StoreID)
		if err != nil {
			return model.User{}, err
		}
		if found && store.Slug == storeSlug {
			return candidate, nil
		}
	}
	return model.User{}, ErrInvalidCredentials
}

func (s *authService) Authenticate(ctx context.Context, token string) (Principal, error) {
	token = strings.TrimSpace(token)
	if token == "" {
		return Principal{}, ErrInvalidToken
	}

	session, found, err := s.sessions.FindByToken(ctx, token)
	if err != nil {
		return Principal{}, err
	}
	if !found || !session.Active(s.clock()) {
		return Principal{}, ErrInvalidToken
	}

	user, found, err := s.users.FindByID(ctx, session.StoreID, session.UserID)
	if err != nil {
		return Principal{}, err
	}
	if !found || !user.IsActive {
		return Principal{}, ErrInvalidToken
	}

	store, found, err := s.stores.FindByID(ctx, session.StoreID)
	if err != nil {
		return Principal{}, err
	}
	if !found {
		return Principal{}, ErrInvalidToken
	}

	role, _, err := s.roles.FindUserRole(ctx, session.StoreID, session.UserID)
	if err != nil {
		return Principal{}, err
	}

	return Principal{SessionID: session.ID, User: user, Store: store, Role: role}, nil
}

func (s *authService) Logout(ctx context.Context, sessionID string) error {
	if sessionID == "" {
		return nil
	}
	return s.sessions.Revoke(ctx, sessionID)
}

func (s *authService) ListDevices(ctx context.Context, principal Principal) ([]model.Session, error) {
	return s.sessions.ListActiveByUser(ctx, principal.Store.ID, principal.User.ID)
}

func (s *authService) RegisterDevice(ctx context.Context, sessionID, name, kind string) error {
	if kind != "desktop" && kind != "web" {
		kind = "web"
	}
	return s.sessions.SetDevice(ctx, sessionID, truncate(strings.TrimSpace(name), 120), kind)
}

func (s *authService) RevokeDevice(ctx context.Context, principal Principal, sessionID string) error {
	session, found, err := s.sessions.FindByID(ctx, sessionID)
	if err != nil {
		return err
	}
	if !found || session.StoreID != principal.Store.ID || session.UserID != principal.User.ID {
		return repository.ErrSessionNotFound
	}
	return s.sessions.Revoke(ctx, sessionID)
}

func (s *authService) storeFromInvite(ctx context.Context, code string) (model.Store, error) {
	code = strings.TrimSpace(code)
	if code == "" {
		return model.Store{}, ErrInviteCodeNeeded
	}
	invite, found, err := s.invites.FindByCode(ctx, code)
	if err != nil {
		return model.Store{}, err
	}
	if !found || !invite.Active(s.clock()) {
		return model.Store{}, ErrInviteCodeInvalid
	}
	store, found, err := s.stores.FindByID(ctx, invite.StoreID)
	if err != nil {
		return model.Store{}, err
	}
	if !found {
		return model.Store{}, repository.ErrStoreNotFound
	}
	return store, nil
}

var slugInvalid = regexp.MustCompile(`[^a-z0-9]+`)

func (s *authService) emailRegistered(ctx context.Context, email string) (bool, error) {
	matches, err := s.users.FindByEmailGlobal(ctx, email)
	if err != nil {
		return false, err
	}
	return len(matches) > 0, nil
}

func (s *authService) uniqueSlug(ctx context.Context, name string) string {
	base := strings.Trim(slugInvalid.ReplaceAllString(strings.ToLower(name), "-"), "-")
	if base == "" {
		base = "workspace"
	}
	if len(base) > 80 {
		base = base[:80]
	}

	slug := base
	for i := 2; i < 50; i++ {
		_, exists, err := s.stores.FindBySlug(ctx, slug)
		if err != nil || !exists {
			return slug
		}
		slug = base + "-" + strconv.Itoa(i)
	}
	return base + "-" + strconv.FormatInt(s.clock().Unix(), 10)
}

func truncate(value string, max int) string {
	value = strings.TrimSpace(value)
	if len(value) <= max {
		return value
	}
	return value[:max]
}
