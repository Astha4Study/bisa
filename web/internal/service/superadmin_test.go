package service

import (
	"context"
	"errors"
	"testing"

	"bisa/internal/model"
)

func TestSystemRoleSuperadminHasAllPermissions(t *testing.T) {
	var superadmin *model.SystemRole
	for i := range model.SystemRoles {
		if model.SystemRoles[i].Name == "superadmin" {
			superadmin = &model.SystemRoles[i]
			break
		}
	}
	if superadmin == nil {
		t.Fatal("system role superadmin not found")
	}
	dimiliki := make(map[string]bool, len(superadmin.Permissions))
	for _, key := range superadmin.Permissions {
		dimiliki[key] = true
	}
	for _, permission := range model.PermissionCatalog {
		if !dimiliki[permission.Key] {
			t.Errorf("superadmin missing permission %q", permission.Key)
		}
	}
}

func TestRegisterRejectsSuperadminRole(t *testing.T) {
	f := newVerificationFixture(t)
	_, err := f.svc.Register(context.Background(), RegisterInput{
		Name:         "Nakal",
		Email:        "nakal@example.com",
		Password:     "bisa-test-password",
		Role:         "superadmin",
		BusinessName: "Toko Nakal",
		ApprovalPIN:  "1234",
	})
	if !errors.Is(err, ErrInvalidRole) {
		t.Fatalf("register superadmin: want ErrInvalidRole, got %v", err)
	}
}
