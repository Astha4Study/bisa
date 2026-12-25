export type Role = 'admin' | 'owner' | 'staff';

export interface Permissions {
  canApproveGate: boolean;
  canEditPolicy: boolean;
  canManageLocalSources: boolean;
  auditScope: 'all' | 'own';
}

export function roleLabel(role: Role): string {
  switch (role) {
    case 'admin':
      return 'Admin';
    case 'owner':
      return 'Owner';
    case 'staff':
      return 'Staff';
  }
}

export function permissionsFor(role: Role): Permissions {
  switch (role) {
    case 'admin':
      return {
        canApproveGate: true,
        canEditPolicy: true,
        canManageLocalSources: true,
        auditScope: 'all',
      };
    case 'owner':
      return {
        canApproveGate: true,
        canEditPolicy: true,
        canManageLocalSources: false,
        auditScope: 'all',
      };
    case 'staff':
      return {
        canApproveGate: false,
        canEditPolicy: false,
        canManageLocalSources: false,
        auditScope: 'own',
      };
  }
}
