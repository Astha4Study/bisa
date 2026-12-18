package service

import (
	"context"
	"errors"
	"strings"
	"time"

	"bisa/internal/model"
	"bisa/internal/repository"
)

// Domain errors returned by the user service.
var (
	ErrUserNotFound = errors.New("user not found")
	ErrEmailTaken   = errors.New("email already registered")
)

// CreateUserInput is the data needed to create a user.
type CreateUserInput struct {
	Name  string
	Email string
	Age   int
}

// UpdateUserInput is the data needed to replace a user's profile (PUT).
type UpdateUserInput struct {
	Name  string
	Email string
	Age   int
}

// UserService is the business-logic contract for users.
type UserService interface {
	List(ctx context.Context) ([]model.User, error)
	Get(ctx context.Context, id string) (model.User, error)
	Create(ctx context.Context, input CreateUserInput) (model.User, error)
	Update(ctx context.Context, id string, input UpdateUserInput) (model.User, error)
	Delete(ctx context.Context, id string) error
}

type userService struct {
	repo  repository.UserRepository
	clock func() time.Time
}

// NewUserService wires the business logic to a user repository.
func NewUserService(repo repository.UserRepository) UserService {
	return &userService{repo: repo, clock: time.Now}
}

func (s *userService) List(ctx context.Context) ([]model.User, error) {
	return s.repo.List(ctx)
}

func (s *userService) Get(ctx context.Context, id string) (model.User, error) {
	user, ok, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return model.User{}, err
	}
	if !ok {
		return model.User{}, ErrUserNotFound
	}
	return user, nil
}

func (s *userService) Create(ctx context.Context, input CreateUserInput) (model.User, error) {
	email := normalizeEmail(input.Email)

	_, exists, err := s.repo.FindByEmail(ctx, email)
	if err != nil {
		return model.User{}, err
	}
	if exists {
		return model.User{}, ErrEmailTaken
	}

	now := s.clock()
	user := model.User{
		Name:      strings.TrimSpace(input.Name),
		Email:     email,
		Age:       input.Age,
		CreatedAt: now,
		UpdatedAt: now,
	}
	return s.repo.Create(ctx, user)
}

func (s *userService) Update(ctx context.Context, id string, input UpdateUserInput) (model.User, error) {
	user, ok, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return model.User{}, err
	}
	if !ok {
		return model.User{}, ErrUserNotFound
	}

	email := normalizeEmail(input.Email)
	if !strings.EqualFold(user.Email, email) {
		existing, exists, err := s.repo.FindByEmail(ctx, email)
		if err != nil {
			return model.User{}, err
		}
		if exists && existing.ID != id {
			return model.User{}, ErrEmailTaken
		}
	}

	user.Name = strings.TrimSpace(input.Name)
	user.Email = email
	user.Age = input.Age
	user.UpdatedAt = s.clock()
	return s.repo.Update(ctx, user)
}

func (s *userService) Delete(ctx context.Context, id string) error {
	_, ok, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return err
	}
	if !ok {
		return ErrUserNotFound
	}
	return s.repo.Delete(ctx, id)
}

func normalizeEmail(email string) string {
	return strings.ToLower(strings.TrimSpace(email))
}
