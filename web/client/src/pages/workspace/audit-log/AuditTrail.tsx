import { SearchIcon } from 'lucide-react';
import { useState } from 'react';
import {
  ActivityTable,
  type AuditEntry,
} from '@/components/table/activity-table';
import { SelectBasic } from '@/components/ui/select-basic';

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
    id: 'LOG-901B',
    time: '11:30 WIB',
    date: '24 Des',
    agent: 'Sales & WA Agent',
    source: 'faktur_pemasok.db',
    action: 'Ubah harga promo paket bakso otomatis',
    detail: 'Dibatalkan oleh Owner via PIN',
    status: 'rejected',
    cost: 'Rp 96',
    tokens: '640 tok',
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
  {
    id: 'LOG-900',
    time: '21:10 WIB',
    date: '23 Des',
    agent: 'POS & Audit Agent',
    source: 'kasir_umkm.db',
    action: 'Tutup buku harian shift malam',
    detail: '142 struk cocok dengan kas laci',
    status: 'approved',
    cost: 'Rp 180',
    tokens: '1,200 tok',
  },
];

const jumlah = (status: AuditEntry['status']) =>
  entries.filter((entry) => entry.status === status).length;

export default function AuditTrail() {
  const [kataKunci, setKataKunci] = useState('');
  const [status, setStatus] = useState('all');

  const cari = kataKunci.trim().toLowerCase();
  const tampil = entries.filter((entry) => {
    const cocokStatus = status === 'all' || entry.status === status;
    const cocokKata =
      cari === '' ||
      [entry.id, entry.agent, entry.source, entry.action, entry.detail]
        .join(' ')
        .toLowerCase()
        .includes(cari);
    return cocokStatus && cocokKata;
  });

  return (
    <section className="overflow-hidden rounded-lg border bg-card shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/40 px-5 py-4 lg:px-6">
        <div className="relative min-w-60 max-w-sm flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            className="h-8 w-full rounded-sm border bg-card pr-3 pl-9 font-sans text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-600/30"
            onChange={(event) => setKataKunci(event.target.value)}
            placeholder="Cari ID log, agen, atau aksi..."
            type="search"
            value={kataKunci}
          />
        </div>

        <SelectBasic
          className="rounded-sm bg-card"
          items={[
            { value: 'all', label: `Semua Status (${entries.length})` },
            { value: 'approved', label: `Disetujui (${jumlah('approved')})` },
            { value: 'pending', label: `Pending (${jumlah('pending')})` },
            { value: 'rejected', label: `Ditolak (${jumlah('rejected')})` },
          ]}
          onValueChange={setStatus}
          value={status}
        />
      </div>

      <ActivityTable entries={tampil} />
    </section>
  );
}
