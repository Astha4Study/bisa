import type { PeranAktif } from './rbac';

export type GateDecision = 'Setujui' | 'Revisi' | 'Tolak';

export type DecisionResult = { ok: true } | { ok: false; error: string };

// Aksi owner yang meminta konfirmasi PIN prototipe.
export type OwnerAction = 'gate' | 'staff-delete';

const PIN_RE = /^\d{4}$/;

const labelAksi: Record<OwnerAction, string> = {
  gate: 'keputusan Approval Gate',
  'staff-delete': 'penghapusan staf',
};

/**
 * Validasi PIN prototipe untuk Approval Gate dan penghapusan staf. PIN belum
 * dibandingkan dengan hash di server; validasi hanya memeriksa 4 digit dan peran.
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
