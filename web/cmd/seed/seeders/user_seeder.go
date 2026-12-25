package seeders

import (
	"context"
	"fmt"

	"golang.org/x/crypto/bcrypt"

	"bisa/internal/model"
	"bisa/internal/repository"
)

// Account describes a user to seed.
type Account struct {
	Email string
	Name  string
	Role  string
}

// SeededUser is a summary of a seeded account for logging.
type SeededUser struct {
	Email string
	Role  string
}

// SeedUsers creates or updates the given accounts with the same password and
// assigns each one its store role.
func SeedUsers(ctx context.Context, users repository.UserRepository, roles repository.RoleRepository, storeID, password string, accounts []Account) ([]SeededUser, error) {
	passwordHash, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return nil, fmt.Errorf("hash password: %w", err)
	}

	seeded := make([]SeededUser, 0, len(accounts))
	for _, account := range accounts {
		existing, found, err := users.FindByEmail(ctx, storeID, account.Email)
		if err != nil {
			return nil, fmt.Errorf("find user %s: %w", account.Email, err)
		}

		var user model.User
		if found {
			existing.PasswordHash = string(passwordHash)
			existing.Name = account.Name
			existing.Role = account.Role
			existing.IsActive = true
			updated, ok, err := users.Update(ctx, storeID, existing)
			if err != nil {
				return nil, fmt.Errorf("update user %s: %w", account.Email, err)
			}
			if !ok {
				return nil, fmt.Errorf("update user: user %s not found", account.Email)
			}
			user = updated
		} else {
			created, err := users.Create(ctx, storeID, model.User{
				StoreID:      storeID,
				Email:        account.Email,
				PasswordHash: string(passwordHash),
				Name:         account.Name,
				Role:         account.Role,
				IsActive:     true,
			})
			if err != nil {
				return nil, fmt.Errorf("create user %s: %w", account.Email, err)
			}
			user = created
		}

		role, ok, err := roles.FindByName(ctx, storeID, account.Role)
		if err != nil {
			return nil, fmt.Errorf("find role %s: %w", account.Role, err)
		}
		if !ok {
			return nil, fmt.Errorf("role %q not found for user %s", account.Role, account.Email)
		}
		if err := roles.Assign(ctx, storeID, user.ID, role.ID, user.ID); err != nil {
			return nil, fmt.Errorf("assign role %s: %w", account.Email, err)
		}

		seeded = append(seeded, SeededUser{Email: account.Email, Role: role.Name})
	}

	return seeded, nil
}
