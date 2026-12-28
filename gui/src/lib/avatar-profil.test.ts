import { describe, expect, it } from 'vitest';
import { opsiAvatarProfil, srcAvatarProfil } from './avatar-profil';

describe('srcAvatarProfil', () => {
  it('memetakan key avatar dari sesi ke aset lokal', () => {
    const item = opsiAvatarProfil[3];
    expect(srcAvatarProfil(item.value)).toBe(item.src);
  });

  it('jatuh ke avatar bawaan untuk key kosong atau tidak dikenal', () => {
    expect(srcAvatarProfil(undefined)).toBe(opsiAvatarProfil[0].src);
    expect(srcAvatarProfil('tidak-dikenal')).toBe(opsiAvatarProfil[0].src);
  });
});
