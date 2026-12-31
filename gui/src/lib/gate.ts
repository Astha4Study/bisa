import type { PeranAktif } from './rbac';

export type GateDecision = 'Setujui' | 'Revisi' | 'Tolak';

export type DecisionResult = { ok: true } | { ok: false; error: string };

// Aksi owner yang wajib dikonfirmasi PIN Approval (4 digit).
export type OwnerAction =
  | 'gate'
  | 'join-approve'
  | 'join-reject'
  | 'staff-edit'
  | 'staff-delete';

const PIN_RE = /^\d{4}$/;

const labelAksi: Record<OwnerAction, string> = {
  gate: 'keputusan Approval Gate',
  'join-approve': 'persetujuan gabung staf',
  'join-reject': 'penolakan gabung staf',
  'staff-edit': 'perubahan data staf',
  'staff-delete': 'penghapusan staf',
};

/**
 * Validasi PIN Approval Owner untuk aksi sensitif (gate, gabung staf, kelola
 * anggota). Prototype: PIN belum dibandingkan dengan hash di server, cukup
 * 4 digit angka dan peran owner.
 */
export function validateApprovalPin(
  role: PeranAktif,
  pin: string,
  action: OwnerAction,
): DecisionResult {
  if (role === 'staff' || role === 'guest') {
    return { ok: false, error: 'Hanya Owner yang dapat mengambil keputusan' };
  }
  if (!PIN_RE.test(pin.trim())) {
    return {
      ok: false,
      error: `Masukkan PIN Owner 4 digit untuk ${labelAksi[action]}.`,
    };
  }
  return { ok: true };
}

export function validateGateDecision(
  role: PeranAktif,
  pin: string,
  _decision: GateDecision,
): DecisionResult {
  if (role === 'staff' || role === 'guest') {
    return { ok: false, error: 'Hanya Owner yang dapat mengambil keputusan' };
  }
  if (!PIN_RE.test(pin)) {
    return { ok: false, error: 'PIN Owner harus 4 digit' };
  }
  return { ok: true };
}
