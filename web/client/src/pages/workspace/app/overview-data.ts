import type { OverviewRange, OverviewSummary } from '@/lib/auth';

export type PeriodId = OverviewRange;

export const periods: {
  id: PeriodId;
  label: string;
}[] = [
  { id: '7d', label: '7 Hari' },
  { id: 'month', label: 'Bulan' },
];

export function formatJumlah(value: number): string {
  return value.toLocaleString('id-ID');
}

export function formatToken(value: number): string {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })}M tok`;
  }
  if (value >= 1_000) {
    return `${(value / 1_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })}K tok`;
  }
  return `${formatJumlah(value)} tok`;
}

export function formatRupiah(value: number): string {
  const bulat = Math.abs(value) >= 100 || value === 0;
  const teks = value.toLocaleString('id-ID', {
    maximumFractionDigits: bulat ? 0 : 2,
    minimumFractionDigits: bulat ? 0 : 2,
  });
  return `Rp ${teks}`;
}

export function persenPerubahan(current: number, previous: number): string {
  if (previous === 0) return current === 0 ? '0%' : 'Baru';
  const perubahan = ((current - previous) / previous) * 100;
  const tanda = perubahan > 0 ? '+' : '';
  return `${tanda}${perubahan.toLocaleString('id-ID', { maximumFractionDigits: 0 })}%`;
}

export function tingkatKeberhasilan(
  summary: OverviewSummary | undefined,
): number | null {
  if (!summary || summary.requests === 0) return null;
  return ((summary.requests - summary.errors) / summary.requests) * 100;
}

export function formatWaktuWIB(
  iso: string | null | undefined,
  denganTanggal = false,
): string {
  if (!iso) return 'Belum ada sinkronisasi';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Belum ada sinkronisasi';
  const opsi: Intl.DateTimeFormatOptions = {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
  };
  if (denganTanggal) {
    opsi.day = 'numeric';
    opsi.month = 'short';
  }
  return `${date.toLocaleString('id-ID', opsi)} WIB`;
}

export function labelTanggalSumbu(tanggal: string, bulanan = false): string {
  const date = new Date(`${tanggal}T00:00:00+07:00`);
  if (Number.isNaN(date.getTime())) return tanggal;
  return date.toLocaleDateString('id-ID', {
    timeZone: 'Asia/Jakarta',
    ...(bulanan ? { month: 'short' } : { weekday: 'short' }),
  });
}
