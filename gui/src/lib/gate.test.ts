import { describe, expect, it } from 'vitest';
import { validateGateDecision } from './gate';

describe('validateGateDecision', () => {
  it('menolak staff mengambil keputusan Approval Gate', () => {
    expect(validateGateDecision('staff', '4821', 'Setujui')).toEqual({
      ok: false,
      error: 'Hanya Owner yang dapat mengambil keputusan',
    });
  });

  it('menolak tamu mengambil keputusan Approval Gate', () => {
    expect(validateGateDecision('guest', '4821', 'Setujui')).toEqual({
      ok: false,
      error: 'Hanya Owner yang dapat mengambil keputusan',
    });
  });

  it('menolak PIN yang bukan 4 digit angka', () => {
    expect(validateGateDecision('owner', '12', 'Setujui')).toEqual({
      ok: false,
      error: 'PIN Owner harus 4 digit',
    });
  });

  it('menerima keputusan owner dengan PIN 4 digit', () => {
    expect(validateGateDecision('owner', '4821', 'Setujui')).toEqual({
      ok: true,
    });
    expect(validateGateDecision('admin', '0000', 'Tolak')).toEqual({
      ok: true,
    });
  });
});
