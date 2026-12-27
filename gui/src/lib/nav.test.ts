import { describe, expect, it } from 'vitest';
import { navGroups } from './nav';

describe('navGroups', () => {
  it('menyusun grup menu dengan Chat sebagai halaman utama dan Kasir POS di Operasional', () => {
    expect(navGroups.map((g) => g.label)).toEqual([
      'Workspace',
      'Operasional',
      'Pengaturan',
    ]);
    expect(navGroups[0].items.map((i) => i.screen)).toEqual(['chat', 'overview']);
    expect(navGroups[0].items[0].title).toBe('Chat Agent');
    expect(navGroups[1].items.map((i) => i.screen)).toEqual([
      'kasir',
      'desktop-sync',
      'approval-gate',
      'audit-log',
    ]);
    expect(navGroups[2].items.map((i) => i.screen)).toEqual(['policy']);
  });
});
