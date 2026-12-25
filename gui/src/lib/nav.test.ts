import { describe, expect, it } from 'vitest';
import { navGroups } from './nav';

describe('navGroups', () => {
  it('menyusun grup menu sesuai urutan sidebar web', () => {
    expect(navGroups.map((g) => g.label)).toEqual([
      'Workspace',
      'Operasional',
      'Pengaturan',
    ]);
    expect(navGroups[0].items.map((i) => i.title)).toEqual([
      'Overview & Usage',
    ]);
    expect(navGroups[1].items.map((i) => i.title)).toEqual([
      'Desktop Sync (.exe)',
      'Approval Gate',
      'Audit Log',
    ]);
    expect(navGroups[2].items.map((i) => i.title)).toEqual([
      'Pengaturan Policy',
    ]);
  });
});
