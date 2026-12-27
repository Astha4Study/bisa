import type { PeranAktif } from './rbac';

export type GateDecision = 'Setujui' | 'Revisi' | 'Tolak';

export type DecisionResult = { ok: true } | { ok: false; error: string };

const PIN_RE = /^\d{4}$/;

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
