package service

import (
	"context"
	"errors"
	"math/rand/v2"
	"strings"
	"time"

	"golang.org/x/crypto/bcrypt"

	"bisa/internal/model"
	"bisa/internal/repository"
)

var (
	ErrUserNotFound    = errors.New("user not found")
	ErrEmailTaken      = errors.New("email already registered for this store")
	ErrInvalidPassword = errors.New("password must contain between 8 and 72 bytes")
	ErrInvalidAvatar   = errors.New("avatar is not valid")
)

var avatarProfilKeys = []string{
	"01-pria-pemilik",
	"02-wanita-hijab-biru",
	"03-pria-topi-kacamata",
	"04-wanita-kacamata",
	"05-pria-peci",
	"06-wanita-hijab-hijau",
	"07-pria-barista",
	"08-wanita-sanggul-kebaya",
	"09-pria-senior-kacamata",
	"10-wanita-hijab-amber",
}

var avatarProfilValid = func() map[string]bool {
	valid := make(map[string]bool, len(avatarProfilKeys))
	for _, key := range avatarProfilKeys {
		valid[key] = true
	}
	return valid
}()

func pilihAvatarAcak() string {
	return avatarProfilKeys[rand.IntN(len(avatarProfilKeys))]
}

type CreateUserInput struct {
	Name     string
	Email    string
	Password string
}

type UpdateUserInput struct {
	Name     string
	Email    string
	Password string
	Avatar   string
}

// MemberSummary is the public-safe view of a workspace anggota. It is exposed
// to every authenticated role (staff included) so staf tahu siapa pemiliknya,
// tanpa membuka email lengkap, hash sandi, atau PIN approval.
type MemberSummary struct {
	ID       string `json:"id"`
	Name     string `json:"name"`
	Role     string `json:"role"`
	IsActive bool   `json:"is_active"`
	IsSelf   bool   `json:"is_self"`
}

type UserService interface {
	List(ctx context.Context, storeID string) ([]model.User, error)
	ListMembers(ctx context.Context, storeID, currentUserID string) ([]MemberSummary, error)
	Get(ctx context.Context, storeID, id string) (model.User, error)
	Create(ctx context.Context, storeID string, input CreateUserInput) (model.User, error)
	Update(ctx context.Context, storeID, id string, input UpdateUserInput) (model.User, error)
	Delete(ctx context.Context, storeID, id string) error
}

type userService struct {
	repo  repository.UserRepository
	clock func() time.Time
}

func NewUserService(repo repository.UserRepository) UserService {
	return &userService{repo: repo, clock: time.Now}
}

func (s *userService) List(ctx context.Context, storeID string) ([]model.User, error) {
	return s.repo.List(ctx, storeID)
}

// ListMembers mengembalikan anggota workspace dalam bentuk ringkas: pemilik,
// staf aktif/nonaktif, ditambah akun pemanggil sendiri (agar tetap terbaca
// meski statusnya masih pending).
func (s *userService) ListMembers(ctx context.Context, storeID, currentUserID string) ([]MemberSummary, error) {
	// Ambil data mentah agar akun pemanggil sendiri tetap terlihat walau masih
	// berstatus pending; visibilitas daftar ringkas diatur khusus di bawah.
	users, err := s.repo.List(ctx, storeID)
	if err != nil {
		return nil, err
	}
	members := make([]MemberSummary, 0, len(users))
	for _, user := range users {
		// Akun berstatus pending belum punya peran; pemiliknya sendiri tetap
		// ditampilkan agar staf tahu siapa yang mengelola workspace.
		if strings.EqualFold(user.Role, "pending") && user.ID != currentUserID {
			continue
		}
		members = append(members, MemberSummary{
			ID:       user.ID,
			Name:     user.Name,
			Role:     user.Role,
			IsActive: user.IsActive,
			IsSelf:   user.ID == currentUserID,
		})
	}
	return members, nil
}

func (s *userService) Get(ctx context.Context, storeID, id string) (model.User, error) {
	user, ok, err := s.repo.FindByID(ctx, storeID, id)
	if err != nil {
		return model.User{}, err
	}
	if !ok {
		return model.User{}, ErrUserNotFound
	}
	return user, nil
}

func (s *userService) Create(ctx context.Context, storeID string, input CreateUserInput) (model.User, error) {
	if storeID == "" {
		return model.User{}, repository.ErrStoreIDRequired
	}
	passwordHash, err := hashPassword(input.Password)
	if err != nil {
		return model.User{}, err
	}

	email := normalizeEmail(input.Email)
	_, exists, err := s.repo.FindByEmail(ctx, storeID, email)
	if err != nil {
		return model.User{}, err
	}
	if exists {
		return model.User{}, ErrEmailTaken
	}

	now := s.clock()
	user := model.User{
		StoreID:      storeID,
		Email:        email,
		PasswordHash: passwordHash,
		Name:         strings.TrimSpace(input.Name),
		Avatar:       pilihAvatarAcak(),
		Role:         "owner",
		IsActive:     true,
		CreatedAt:    now,
		UpdatedAt:    now,
	}
	created, err := s.repo.Create(ctx, storeID, user)
	if errors.Is(err, repository.ErrDuplicateEmail) {
		return model.User{}, ErrEmailTaken
	}
	return created, err
}

func (s *userService) Update(ctx context.Context, storeID, id string, input UpdateUserInput) (model.User, error) {
	user, err := s.Get(ctx, storeID, id)
	if err != nil {
		return model.User{}, err
	}

	email := normalizeEmail(input.Email)
	if !strings.EqualFold(user.Email, email) {
		existing, exists, err := s.repo.FindByEmail(ctx, storeID, email)
		if err != nil {
			return model.User{}, err
		}
		if exists && existing.ID != id {
			return model.User{}, ErrEmailTaken
		}
	}

	user.Name = strings.TrimSpace(input.Name)
	user.Email = email
	if input.Avatar != "" {
		if !avatarProfilValid[input.Avatar] {
			return model.User{}, ErrInvalidAvatar
		}
		user.Avatar = input.Avatar
	}
	if input.Password != "" {
		passwordHash, err := hashPassword(input.Password)
		if err != nil {
			return model.User{}, err
		}
		user.PasswordHash = passwordHash
	}
	user.UpdatedAt = s.clock()

	updated, ok, err := s.repo.Update(ctx, storeID, user)
	if errors.Is(err, repository.ErrDuplicateEmail) {
		return model.User{}, ErrEmailTaken
	}
	if err != nil {
		return model.User{}, err
	}
	if !ok {
		return model.User{}, ErrUserNotFound
	}
	return updated, nil
}

func (s *userService) Delete(ctx context.Context, storeID, id string) error {
	if _, err := s.Get(ctx, storeID, id); err != nil {
		return err
	}
	return s.repo.Delete(ctx, storeID, id)
}

func hashPassword(password string) (string, error) {
	if len(password) < 8 || len(password) > 72 {
		return "", ErrInvalidPassword
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return "", err
	}
	return string(hash), nil
}

func normalizeEmail(email string) string {
	return strings.ToLower(strings.TrimSpace(email))
}
