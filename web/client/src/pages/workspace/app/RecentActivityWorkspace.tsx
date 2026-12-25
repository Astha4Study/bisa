import { BadgeCheckIcon } from 'lucide-react';
import { useState } from 'react';
import {
  ActivityTable,
  type AuditEntry,
} from '@/components/table/activity-table';
import { cn } from '@/lib/utils';

const entries: AuditEntry[] = [
  {
    id: 'LOG-904',
    time: '19:42 WIB',
    date: '24 Des',
    agent: 'Sales & WA Agent',
    source: 'faktur_pemasok.db',
    action: 'Kirim 12 pengingat faktur jatuh tempo',
    detail: '12/12 pesan WhatsApp terkirim',
    status: 'approved',
    cost: 'Rp 213',
    tokens: '1,420 tok',
  },
  {
    id: 'LOG-903',
    time: '16:15 WIB',
    date: '24 Des',
    agent: 'POS & Audit Agent',
    source: 'kasir_umkm.db',
    action: 'Deteksi anomali diskon manual (#TRX-892)',
    detail: 'Diskon 85% ditahan otomatis',
    status: 'pending',
    cost: 'Rp 134',
    tokens: '890 tok',
  },
  {
    id: 'LOG-902',
    time: '14:20 WIB',
    date: '24 Des',
    agent: 'Inventory Agent',
    source: 'laporan_penjualan.xlsx',
    action: 'Ajukan draf PO restock daging sapi (+20 kg)',
    detail: 'Estimasi Rp 2.400.000 • Stok 3 kg',
    status: 'pending',
    cost: 'Rp 173',
    tokens: '1,150 tok',
  },
  {
    id: 'LOG-901',
    time: '09:05 WIB',
    date: '24 Des',
    agent: 'Planner Agent',
    source: 'kasir_umkm.db',
    action: 'Rekap omzet & margin menu mingguan',
    detail: 'Ringkasan 7 hari siap diunduh',
    status: 'approved',
    cost: 'Rp 306',
    tokens: '2,040 tok',
  },
];

const filters = [
  { value: 'all', label: 'Semua' },
  { value: 'approved', label: 'Disetujui' },
  { value: 'pending', label: 'Pending' },
] as const;

export default function RecentActivityWorkspace() {
  const [filter, setFilter] = useState<'all' | 'approved' | 'pending'>('all');
  const visible =
    filter === 'all'
      ? entries
      : entries.filter((entry) => entry.status === filter);

  return (
    <section className="overflow-hidden rounded-lg border bg-card shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/40 px-5 py-4 lg:px-6">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="font-title text-base font-medium tracking-tight text-foreground">
            Riwayat Aktivitas &amp; Audit Trail
          </h2>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
            <BadgeCheckIcon aria-hidden="true" className="size-3" />
            <span className="font-label text-xs">AES-256 Lokal</span>
          </span>
        </div>

        <div className="inline-flex items-center gap-1 rounded-sm border bg-card p-1">
          {filters.map(({ value, label }) => (
            <button
              className={cn(
                'rounded-sm px-3 py-1 font-label text-xs tabular-nums transition-colors',
                filter === value
                  ? 'bg-muted text-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
              key={value}
              onClick={() => setFilter(value)}
              type="button"
            >
              {label} (
              {value === 'all'
                ? entries.length
                : entries.filter((entry) => entry.status === value).length}
              )
            </button>
          ))}
        </div>
      </div>

      <ActivityTable entries={visible} />
    </section>
  );
}
