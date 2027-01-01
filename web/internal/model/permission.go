package model

// PermissionCatalog is the set of capability keys the API understands. The
// permission rows themselves live in the permissions table; this catalog is
// used to validate keys and to seed built-in roles for new stores.
var PermissionCatalog = []Permission{
	{Key: "workspace.manage", Description: "Ubah profil dan pengaturan workspace"},
	{Key: "user.manage", Description: "Kelola anggota workspace"},
	{Key: "role.manage", Description: "Kelola role dan hak akses (RBAC)"},
	{Key: "invite.manage", Description: "Buat dan cabut kode undangan"},
	{Key: "transaction.read", Description: "Lihat transaksi"},
	{Key: "transaction.write", Description: "Catat dan ubah transaksi"},
	{Key: "task.manage", Description: "Jalankan dan kelola agent task"},
	{Key: "approval.decide", Description: "Putuskan approval gate"},
	{Key: "audit.read", Description: "Lihat audit log"},
	{Key: "desktop.sync", Description: "Sinkronkan sumber lokal desktop dengan workspace"},
}

// SystemRole is a built-in RBAC role definition seeded per store.
type SystemRole struct {
	Name        string
	Description string
	Permissions []string
}

// SystemRoles are the built-in roles, mirroring the migration backfill.
var SystemRoles = []SystemRole{
	{
		Name:        "superadmin",
		Description: "Superadmin platform dengan semua hak akses",
		Permissions: []string{
			"workspace.manage", "user.manage", "role.manage", "invite.manage",
			"transaction.read", "transaction.write", "task.manage",
			"approval.decide", "audit.read", "desktop.sync",
		},
	},
	{
		Name:        "owner",
		Description: "Pemilik usaha dengan tim",
		Permissions: []string{
			"workspace.manage", "user.manage", "role.manage", "invite.manage",
			"transaction.read", "transaction.write", "task.manage",
			"approval.decide", "audit.read", "desktop.sync",
		},
	},
	{
		Name:        "staff",
		Description: "Anggota workspace Owner",
		Permissions: []string{
			"transaction.read", "transaction.write", "task.manage",
		},
	},
}

// IsKnownPermission reports whether key exists in PermissionCatalog.
func IsKnownPermission(key string) bool {
	for _, permission := range PermissionCatalog {
		if permission.Key == key {
			return true
		}
	}
	return false
}

// IsSystemRoleName reports whether name is one of the built-in role names.
func IsSystemRoleName(name string) bool {
	for _, role := range SystemRoles {
		if role.Name == name {
			return true
		}
	}
	return false
}
