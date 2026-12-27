import { describe, expect, it } from 'vitest';
import { permissionsFor, roleLabel } from './rbac';

describe('permissionsFor', () => {
  it('admin dapat menyetujui gate, mengubah policy, menautkan sumber lokal, dan melihat semua audit', () => {
    expect(permissionsFor('admin')).toEqual({
      canApproveGate: true,
      canEditPolicy: true,
      canManageLocalSources: true,
      auditScope: 'all',
    });
  });

  it('owner adalah otoritas Approval Gate dan policy, tetapi tidak mengelola sumber lokal', () => {
    expect(permissionsFor('owner')).toEqual({
      canApproveGate: true,
      canEditPolicy: true,
      canManageLocalSources: false,
      auditScope: 'all',
    });
  });

  it('staff tidak boleh menyetujui gate, ubah policy, atau kelola sumber lokal, dan audit dibatasi miliknya', () => {
    expect(permissionsFor('staff')).toEqual({
      canApproveGate: false,
      canEditPolicy: false,
      canManageLocalSources: false,
      auditScope: 'own',
    });
  });

  it('tamu hanya dapat melihat: tidak boleh menjalankan aksi apa pun, tetapi dapat melihat semua audit', () => {
    expect(permissionsFor('guest')).toEqual({
      canApproveGate: false,
      canEditPolicy: false,
      canManageLocalSources: false,
      auditScope: 'all',
    });
  });
});

describe('roleLabel', () => {
  it('mengembalikan label peran berhuruf awal kapital', () => {
    expect(roleLabel('admin')).toBe('Admin');
    expect(roleLabel('owner')).toBe('Owner');
    expect(roleLabel('staff')).toBe('Staff');
    expect(roleLabel('guest')).toBe('Tamu');
  });
});
