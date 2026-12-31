package service

import (
	"context"
	"testing"

	"bisa/internal/model"
)

type stubUserRepo struct {
	users []model.User
}

func (s *stubUserRepo) List(context.Context, string) ([]model.User, error) {
	return s.users, nil
}

func (s *stubUserRepo) FindByID(context.Context, string, string) (model.User, bool, error) {
	return model.User{}, false, nil
}

func (s *stubUserRepo) FindByEmail(context.Context, string, string) (model.User, bool, error) {
	return model.User{}, false, nil
}

func (s *stubUserRepo) Create(_ context.Context, _ string, user model.User) (model.User, error) {
	return user, nil
}

func (s *stubUserRepo) Update(_ context.Context, _ string, user model.User) (model.User, bool, error) {
	return user, true, nil
}

func (s *stubUserRepo) FindByEmailGlobal(context.Context, string) ([]model.User, error) {
	return nil, nil
}

func (s *stubUserRepo) ListApprovalPINHashes(context.Context) ([]string, error) {
	return nil, nil
}

func (s *stubUserRepo) Delete(context.Context, string, string) error {
	return nil
}

func TestListUsersMenyertakanStafMenungguPersetujuan(t *testing.T) {
	repo := &stubUserRepo{users: []model.User{
		{ID: "u1", Name: "pemilik", Role: "owner"},
		{ID: "u2", Name: "Staf Baru", Role: "pending"},
		{ID: "u3", Name: "Staf Lama", Role: "staff"},
	}}
	svc := NewUserService(repo)

	users, err := svc.List(context.Background(), "store-1")
	if err != nil {
		t.Fatalf("List error: %v", err)
	}
	if len(users) != 3 {
		t.Fatalf("ingin seluruh 3 pengguna, dapat %d: %+v", len(users), users)
	}
	var pendingDitemukan bool
	for _, user := range users {
		if user.ID == "u2" && user.Role == "pending" {
			pendingDitemukan = true
		}
	}
	if !pendingDitemukan {
		t.Fatalf("akun pending harus tetap dikembalikan oleh List: %+v", users)
	}
}

func TestListMembersMenyertakanPemanggilDanMenyembunyikanPendingLain(t *testing.T) {
	repo := &stubUserRepo{users: []model.User{
		{ID: "u1", Name: "pemilik", Role: "owner"},
		{ID: "u2", Name: "Saya", Role: "pending"},
		{ID: "u3", Name: "Staf Lama", Role: "staff"},
		{ID: "u4", Name: "Pendaftar Baru", Role: "pending"},
	}}
	svc := NewUserService(repo)

	members, err := svc.ListMembers(context.Background(), "store-1", "u2")
	if err != nil {
		t.Fatalf("ListMembers error: %v", err)
	}
	if len(members) != 3 {
		t.Fatalf("ingin 3 anggota, dapat %d: %+v", len(members), members)
	}
	var diri bool
	for _, member := range members {
		if member.ID == "u4" {
			t.Fatalf("pending lain tidak boleh tampil: %+v", member)
		}
		if member.ID == "u2" {
			diri = member.IsSelf && member.Role == "pending"
		}
	}
	if !diri {
		t.Fatalf("pemanggil sendiri harus tampil: %+v", members)
	}
}
