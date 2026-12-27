// 'PIN' = kartu sudah disetujui di antrean dan menunggu PIN Owner.
export type StatusTiket = 'Menunggu' | 'PIN' | 'Setujui' | 'Tolak';

export type Tiket = {
  id: string;
  agent: string;
  time: string;
  trigger: string;
  title: string;
  primary: { label: string; value: string };
  secondary: { label: string; value: string };
  status: StatusTiket;
};

// shortcut: tiket masih data lokal; ganti ke GET /approvals saat endpoint backend tersedia.
// Dipakai bersama oleh halaman Approval Gate dan kartu ringkas di Overview.
export const tiketAwal: Tiket[] = [
  {
    id: 'tkt-892',
    agent: 'POS & Audit Agent',
    time: '16:15 WIB • 890 tok',
    trigger: 'Pemicu Gate: Diskon Manual > 20%',
    title: 'Anomali diskon manual 85% pada struk #TRX-892',
    primary: { label: 'Dampak Finansial', value: 'Selisih Rp 127.500' },
    secondary: { label: 'Sumber Shift', value: 'Kasir: Rina (Malam)' },
    status: 'Menunggu',
  },
  {
    id: 'tkt-po',
    agent: 'Inventory Agent',
    time: '14:20 WIB • 1.150 tok',
    trigger: 'Pemicu Gate: Nilai PO > Rp 500.000',
    title: 'Ajukan draf PO restock daging sapi (+20 kg) ke Pemasok',
    primary: { label: 'Estimasi Nilai PO', value: 'Rp 2.400.000' },
    secondary: { label: 'Status Gudang', value: 'Sisa 3 kg (+20 kg)' },
    status: 'Menunggu',
  },
];

export const labelStatus: Record<StatusTiket, string> = {
  Menunggu: 'Ditahan',
  PIN: 'Menunggu PIN',
  Setujui: 'Disetujui',
  Tolak: 'Ditolak',
};

export function toneStatus(status: StatusTiket) {
  switch (status) {
    case 'Setujui':
      return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300';
    case 'Tolak':
      return 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300';
    case 'PIN':
      return 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300';
    default:
      return 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-200';
  }
}

/** Menit sejak 00:00 dari jam di `time` ("16:15 WIB • 890 tok" → 975). */
function menitTiket(tiket: Tiket): number {
  const [jam, menit] = (tiket.time.split(' ')[0] ?? '').split(':');
  const angkaJam = Number(jam);
  const angkaMenit = Number(menit);
  if (Number.isNaN(angkaJam) || Number.isNaN(angkaMenit)) return 0;
  return angkaJam * 60 + angkaMenit;
}

/** Mengambil tiket terbaru lebih dulu, lalu memotong sejumlah yang diminta. */
export function tiketTerbaru(daftar: Tiket[], jumlah: number): Tiket[] {
  return [...daftar]
    .sort((a, b) => menitTiket(b) - menitTiket(a))
    .slice(0, jumlah);
}

/** Jumlah tiket yang masih menunggu keputusan owner. */
export function hitungTertunda(daftar: Tiket[]): number {
  return daftar.filter(
    (tiket) => tiket.status === 'Menunggu' || tiket.status === 'PIN',
  ).length;
}
