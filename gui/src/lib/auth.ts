import type { Role } from './rbac';

export interface LoginInput {
  email: string;
  password: string;
}

export type PosisiTugas = 'Kasir Shift' | 'Admin Gudang';

export interface RoleSetupInput {
  namaUsaha?: string;
  pin?: string;
  kodeWorkspace?: string;
  posisi?: PosisiTugas | '';
}

const PIN_RE = /^\d{4}$/;

export function validateLogin(input: LoginInput): Record<string, string> {
  const errors: Record<string, string> = {};
  const email = input.email.trim();

  if (!email) {
    errors.email = 'Email wajib diisi';
  } else if (!email.includes('@')) {
    errors.email = 'Format email tidak valid';
  }
  if (!input.password) {
    errors.password = 'Kata sandi wajib diisi';
  }
  return errors;
}

export function validateRoleSetup(
  role: Role,
  input: RoleSetupInput,
): Record<string, string> {
  const errors: Record<string, string> = {};

  if (role === 'staff') {
    if (!input.kodeWorkspace?.trim()) {
      errors.kodeWorkspace = 'Kode workspace wajib diisi';
    }
    if (!input.posisi) {
      errors.posisi = 'Posisi tugas wajib dipilih';
    }
    return errors;
  }

  if (!input.namaUsaha?.trim()) {
    errors.namaUsaha = 'Nama usaha wajib diisi';
  }
  if (!PIN_RE.test(input.pin ?? '')) {
    errors.pin = 'PIN harus 4 digit angka';
  }
  return errors;
}
