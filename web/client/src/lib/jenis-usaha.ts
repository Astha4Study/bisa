export type OpsiJenisUsaha = { label: string; value: string };

/** Pilihan jenis usaha yang sama untuk onboarding, pengaturan akun, dan policy. */
export const jenisUsahaDasar: OpsiJenisUsaha[] = [
  { label: 'Ritel / Toko', value: 'ritel' },
  { label: 'Jasa / Layanan', value: 'jasa' },
];

export const PLACEHOLDER_JENIS_LAIN = 'Tulis jenis usaha lain…';

export function jenisUsahaStandar(value?: string): boolean {
  return value === 'ritel' || value === 'jasa';
}

/** Opsi dropdown: pilihan dasar ditambah jenis kustom yang sedang tersimpan. */
export function opsiJenisUsaha(jenis?: string): OpsiJenisUsaha[] {
  if (jenis && !jenisUsahaDasar.some((item) => item.value === jenis)) {
    return [...jenisUsahaDasar, { label: jenis, value: jenis }];
  }
  return jenisUsahaDasar;
}

/** Label ringkas untuk menampilkan jenis usaha di teks. */
export function labelJenisUsaha(value?: string): string {
  if (!value) return 'Jenis usaha belum diisi';
  return jenisUsahaDasar.find((item) => item.value === value)?.label ?? value;
}
