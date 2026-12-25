import { useState } from 'react';
import {
  SyncLogTable,
  type SyncLogEntry,
} from '@/components/table/sync-log-table';

const entries: SyncLogEntry[] = [
  {
    id: 'SYNC-408',
    time: '19:44 WIB',
    date: '24 Des',
    source: 'kasir_umkm.db',
    folder: 'C:\\BISA\\pos\\',
    change: '+14 struk transaksi baru',
    detail: 'Checksum SHA-256 terverifikasi',
    status: 'success',
    duration: '14 ms',
    size: '42 KB',
  },
  {
    id: 'SYNC-407',
    time: '19:30 WIB',
    date: '24 Des',
    source: 'laporan_penjualan.xlsx',
    folder: 'D:\\Toko\\Rekap\\',
    change: 'Pembaruan stok daging & mie',
    detail: 'Sheet Harian & Stok dibaca ulang',
    status: 'success',
    duration: '28 ms',
    size: '118 KB',
  },
  {
    id: 'SYNC-406',
    time: '19:00 WIB',
    date: '24 Des',
    source: 'faktur_pemasok.db',
    folder: 'C:\\BISA\\faktur\\',
    change: 'Cek jatuh tempo 12 faktur',
    detail: '3 tagihan masuk antrean pengingat',
    status: 'success',
    duration: '19 ms',
    size: '26 KB',
  },
  {
    id: 'SYNC-405',
    time: '16:15 WIB',
    date: '24 Des',
    source: 'kasir_umkm.db',
    folder: 'C:\\BISA\\pos\\',
    change: 'Deteksi anomali struk #TRX-892',
    detail: 'Diteruskan ke Approval Gate Owner',
    status: 'pending',
    duration: '16 ms',
    size: '38 KB',
  },
];

const sources = Array.from(new Set(entries.map((entry) => entry.source)));

export default function RecentSync() {
  const [filter, setFilter] = useState('all');
  const visible =
    filter === 'all'
      ? entries
      : entries.filter((entry) => entry.source === filter);

  return (
    <section className="overflow-hidden rounded-lg border bg-card shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/40 px-5 py-4 lg:px-6">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="font-title text-base font-semibold tracking-tight text-foreground">
            Log Sinkronisasi Terbaru
          </h2>
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-label text-xs text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
            AES-256 • Read-Only
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="whitespace-nowrap font-label text-xs text-muted-foreground">
            Filter:
          </span>
          <select
            className="rounded-sm border bg-card py-1.5 pr-8 pl-2.5 font-label text-xs text-foreground focus-visible:border-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            onChange={(event) => setFilter(event.target.value)}
            value={filter}
          >
            <option value="all">Semua Sumber ({entries.length})</option>
            {sources.map((source) => (
              <option key={source} value={source}>
                {source}
              </option>
            ))}
          </select>
        </div>
      </div>

      <SyncLogTable entries={visible} />
    </section>
  );
}
