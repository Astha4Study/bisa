export type Role = 'owner' | 'staff';
export type PeranAktif = Role | 'guest';

export interface Permissions {
  canApproveGate: boolean;
  canEditPolicy: boolean;
  canManageLocalSources: boolean;
  canManageUsers: boolean;
  auditScope: 'all' | 'own';
}

export function roleLabel(role: PeranAktif): string {
  switch (role) {
    case 'owner':
      return 'Owner';
    case 'staff':
      return 'Staff';
    case 'guest':
      return 'Tamu';
  }
}

export function permissionsFor(role: PeranAktif): Permissions {
  switch (role) {
    case 'owner':
      return {
        canApproveGate: true,
        canEditPolicy: true,
        canManageLocalSources: true,
        canManageUsers: true,
        auditScope: 'all',
      };
    case 'staff':
      return {
        canApproveGate: false,
        canEditPolicy: false,
        canManageLocalSources: false,
        canManageUsers: false,
        auditScope: 'own',
      };
    case 'guest':
      return {
        canApproveGate: false,
        canEditPolicy: false,
        canManageLocalSources: false,
        canManageUsers: false,
        auditScope: 'all',
      };
  }
}
