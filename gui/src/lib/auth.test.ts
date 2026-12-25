import { describe, expect, it } from 'vitest';
import { validateLogin, validateRoleSetup } from './auth';

describe('validateLogin', () => {
  it('menolak email dan kata sandi kosong', () => {
    const errs = validateLogin({ email: '', password: '' });
    expect(errs.email).toBe('Email wajib diisi');
    expect(errs.password).toBe('Kata sandi wajib diisi');
  });

  it('menolak format email tanpa @', () => {
    const errs = validateLogin({ email: 'bukan-email', password: 'rahasia123' });
    expect(errs.email).toBe('Format email tidak valid');
    expect(errs.password).toBeUndefined();
  });

  it('menerima email valid dan kata sandi terisi', () => {
    expect(
      validateLogin({ email: 'pakbudi@warung.id', password: 'rahasia123' }),
    ).toEqual({});
  });
});

describe('validateRoleSetup', () => {
  it('admin/owner wajib mengisi nama usaha dan PIN 4 digit', () => {
    expect(validateRoleSetup('owner', { namaUsaha: '', pin: '' })).toEqual({
      namaUsaha: 'Nama usaha wajib diisi',
      pin: 'PIN harus 4 digit angka',
    });
    expect(
      validateRoleSetup('admin', { namaUsaha: 'Warung Bakso Berkah', pin: '12a' }),
    ).toEqual({ pin: 'PIN harus 4 digit angka' });
  });

  it('admin/owner menerima nama usaha dan PIN 4 digit', () => {
    expect(
      validateRoleSetup('owner', {
        namaUsaha: 'Warung Bakso Berkah',
        pin: '4821',
      }),
    ).toEqual({});
  });

  it('staff wajib mengisi kode workspace dan memilih posisi tugas', () => {
    expect(validateRoleSetup('staff', { kodeWorkspace: '', posisi: '' })).toEqual({
      kodeWorkspace: 'Kode workspace wajib diisi',
      posisi: 'Posisi tugas wajib dipilih',
    });
  });

  it('staff menerima kode workspace dan posisi yang valid', () => {
    expect(
      validateRoleSetup('staff', {
        kodeWorkspace: 'BISA-01',
        posisi: 'Kasir Shift',
      }),
    ).toEqual({});
  });
});
