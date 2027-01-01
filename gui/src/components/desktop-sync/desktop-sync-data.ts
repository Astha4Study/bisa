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

export function buatTelemetriEngine(
  totalBaris: number,
  sumberAktif: number,
  terhubung: boolean,
  watcherJeda: boolean,
) {
  return [
    {
      label: 'Status Engine',
      value: terhubung ? 'Terhubung' : 'Belum terhubung',
      note: terhubung
        ? `Port lokal aktif • ${sumberAktif} sumber aktif`
        : 'Engine lokal belum berjalan',
    },
    {
      label: 'Total Baris Lokal',
      value: `${new Intl.NumberFormat('id-ID').format(totalBaris)} baris`,
      note: `${sumberAktif} sumber file aktif`,
    },
    {
      label: 'Status Watcher',
      value: watcherJeda ? 'Dijeda' : 'Memantau',
      note: watcherJeda ? 'Pemantauan lokal dihentikan sementara' : 'Memantau perubahan folder lokal',
    },
    {
      label: 'Proteksi Data',
      value: 'Read-Only',
      note: 'Izin baca diatur per sumber',
    },
  ];
}

export const ikonSumberBaru = FolderOpenIcon;
