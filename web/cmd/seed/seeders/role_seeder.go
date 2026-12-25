package seeders

import (
	"context"
	"fmt"

	"bisa/internal/repository"
)

// SeedRoles ensures the system roles (admin, owner, staff) and their
// permissions exist for the given store.
func SeedRoles(ctx context.Context, roles repository.RoleRepository, storeID string) error {
	if err := roles.EnsureSystemRoles(ctx, storeID); err != nil {
		return fmt.Errorf("ensure system roles: %w", err)
	}
	return nil
}
