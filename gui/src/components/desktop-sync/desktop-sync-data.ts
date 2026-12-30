import {
  DatabaseIcon,
  FolderOpenIcon,
  TableIcon,
  type LucideIcon,
} from 'lucide-react';

export interface SumberLokal {
  id: string;
  name: string;
  folder: string;
  kind: string;
  schema: string;
  count: string;
  icon: LucideIcon;
  status: 'Synced' | 'Menunggu Gate' | 'Watcher Aktif';
  files?: string[];
  filePath?: string;
  rows?: number;
  dbId?: number;
  serverId?: string;
  hanyaServer?: boolean;
}

export interface LogSync {
  id: string;
  waktu: string;
  tanggal: string;
  source: string;
  folder: string;
  perubahan: string;
  detail: string;
  status: 'Berhasil' | 'Menunggu Gate' | 'Gagal';
  durasi: string;
  ukuran: string;
}

export const sumberAwal: SumberLokal[] = [];

export function ikonUntukFile(name: string): LucideIcon {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'db' || ext === 'sqlite' || ext === 'sqlite3') return DatabaseIcon;
  if (ext === 'xlsx' || ext === 'xls' || ext === 'csv') return TableIcon;
  return FolderOpenIcon;
}

export const logAwal: LogSync[] = [
  {
    id: '#SYNC-408',
    waktu: '19:44 WIB',
    tanggal: '24 Des',
    source: 'kasir_umkm.db',
    folder: 'C:\\BISA\\pos\\',
    perubahan: '+14 struk transaksi baru',
    detail: 'Checksum SHA-256 terverifikasi',
    status: 'Berhasil',
    durasi: '14 ms',
    ukuran: '42 KB',
  },
  {
    id: '#SYNC-407',
    waktu: '19:30 WIB',
    tanggal: '24 Des',
    source: 'laporan_penjualan.xlsx',
    folder: 'D:\\Toko\\Rekap\\',
    perubahan: 'Pembaruan stok daging & mie',
    detail: 'Sheet Harian & Stok dibaca ulang',
    status: 'Berhasil',
    durasi: '28 ms',
    ukuran: '118 KB',
  },
  {
    id: '#SYNC-406',
    waktu: '19:00 WIB',
    tanggal: '24 Des',
    source: 'faktur_pemasok.db',
    folder: 'C:\\BISA\\faktur\\',
    perubahan: 'Cek jatuh tempo 12 faktur',
    detail: '3 tagihan masuk antrean pengingat',
    status: 'Berhasil',
    durasi: '19 ms',
    ukuran: '26 KB',
  },
  {
    id: '#SYNC-405',
    waktu: '16:15 WIB',
    tanggal: '24 Des',
    source: 'kasir_umkm.db',
    folder: 'C:\\BISA\\pos\\',
    perubahan: 'Deteksi anomali struk #TRX-892',
    detail: 'Diteruskan ke Approval Gate Owner',
    status: 'Menunggu Gate',
    durasi: '16 ms',
    ukuran: '38 KB',
  },
];

export function buatTelemetriEngine(totalBaris: number, sumberAktif: number) {
  return [
    {
      label: 'Status Engine',
      value: 'Terhubung',
      note: 'Uptime 99.8% hari ini',
    },
    {
      label: 'Total Baris Lokal',
      value: `${new Intl.NumberFormat('id-ID').format(totalBaris)} baris`,
      note: `${sumberAktif} sumber file aktif`,
    },
    {
      label: 'Interval Watcher',
      value: '30 detik',
      note: 'Hemat CPU & RAM (<80 MB)',
    },
    {
      label: 'Proteksi Data',
      value: 'Read-Only',
      note: 'Enkripsi lokal aktif',
    },
  ];
}

export const ikonSumberBaru = FolderOpenIcon;
