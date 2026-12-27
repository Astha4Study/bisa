import { HashIcon, SearchIcon, ShieldCheckIcon, WalletIcon } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge, Card, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { permissionsFor, type PeranAktif } from '@/lib/rbac';
import { cn } from '@/lib/utils';

type StatusAudit = 'Disetujui' | 'Ditahan';

interface BarisAudit {
  waktu: string;
  aktor: string;
  aksi: string;
  pemicu: string;
  validator: string;
  usage: string;
  hash: string;
  status: StatusAudit;
  milikSendiri: boolean;
}

const barisAwal: BarisAudit[] = [
  {
    waktu: '16:15 WIB',
    aktor: 'POS & Audit Agent',
    aksi: 'Menahan struk #TRX-892',
    pemicu: 'Diskon manual 85% > batas 20%',
    validator: 'Menunggu PIN Owner',
    usage: '890 tok',
    hash: 'a91f…c3e2',
    status: 'Ditahan',
    milikSendiri: false,
  },
  {
    waktu: '14:20 WIB',
    aktor: 'Inventory Agent',
    aksi: 'Draf PO daging sapi +20 kg',
    pemicu: 'Nilai PO > Rp 500.000',
    validator: 'Menunggu PIN Owner',
    usage: '1.150 tok',
    hash: '5b07…d18a',
    status: 'Ditahan',
    milikSendiri: false,
  },
  {
    waktu: '11:05 WIB',
    aktor: 'Kasir: Rina',
    aksi: 'Input tujuan: cek anomali penjualan',
    pemicu: 'Tujuan operasional harian',
    validator: 'Tanpa gate (read-only)',
    usage: '410 tok',
    hash: '9c44…1f60',
    status: 'Disetujui',
    milikSendiri: true,
  },
];

const ringkasan = [
  { label: 'Aktivitas 7 Hari', value: '128' },
  { label: 'Estimasi Biaya AI', value: 'Rp 6.400' },
  { label: 'Integritas Hash', value: 'SHA-256' },
  { label: 'Sinkronisasi', value: 'Tersinkron' },
];

const filters: ('Semua' | StatusAudit)[] = ['Semua', 'Disetujui', 'Ditahan'];

export function AuditLog({ role }: { role: PeranAktif }) {
  const izin = permissionsFor(role);
  const [filter, setFilter] = useState<'Semua' | StatusAudit>('Semua');
  const [cari, setCari] = useState('');

  const baris = useMemo(() => {
    return barisAwal
      .filter((b) => (izin.auditScope === 'own' ? b.milikSendiri : true))
      .filter((b) => (filter === 'Semua' ? true : b.status === filter))
      .filter((b) =>
        cari.trim()
          ? `${b.aksi} ${b.aktor}`.toLowerCase().includes(cari.toLowerCase())
          : true,
      );
  }, [izin.auditScope, filter, cari]);

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {ringkasan.map((r, i) => (
          <Card className="px-4 py-4 sm:px-5" key={r.label}>
            <div className="flex items-center justify-between">
              <span className="font-label text-xs text-muted-foreground">
                {r.label}
              </span>
              {i === 1 ? (
                <WalletIcon className="size-4 text-muted-foreground" />
              ) : i === 2 ? (
                <HashIcon className="size-4 text-muted-foreground" />
              ) : (
                <ShieldCheckIcon className="size-4 text-muted-foreground" />
              )}
            </div>
            <p className="font-title text-fluid-metric font-bold text-foreground tabular-nums">
              {r.value}
            </p>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader
          action={
            <div className="relative w-full sm:w-56">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                aria-label="Cari log"
                className="h-9 pl-8"
                onChange={(e) => setCari(e.target.value)}
                placeholder="Cari aksi atau aktor…"
                value={cari}
              />
            </div>
          }
          subtitle={
            izin.auditScope === 'own'
              ? 'Menampilkan log milik Anda saja.'
              : 'Riwayat eksekusi agen dan operator.'
          }
          title="Audit Trail"
        />

        <div className="flex flex-wrap items-center gap-2 border-b px-4 py-3 sm:px-5">
          {filters.map((f) => (
            <button
              className={cn(
                'rounded-md border px-3 py-1 font-sans text-xs transition',
                filter === f
                  ? 'border-blue-600 bg-blue-600 text-white'
                  : 'border-border text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
              key={f}
              onClick={() => setFilter(f)}
              type="button"
            >
              {f}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left">
            <thead>
              <tr className="border-b font-label text-xs text-muted-foreground">
                <th className="px-5 py-2 font-normal">Waktu</th>
                <th className="px-5 py-2 font-normal">Aktor / Agen</th>
                <th className="px-5 py-2 font-normal">Aksi</th>
                <th className="px-5 py-2 font-normal">Pemicu</th>
                <th className="px-5 py-2 font-normal">Validator</th>
                <th className="px-5 py-2 font-normal">Usage</th>
                <th className="px-5 py-2 font-normal">Hash</th>
                <th className="px-5 py-2 font-normal">Status</th>
              </tr>
            </thead>
            <tbody>
              {baris.length === 0 ? (
                <tr>
                  <td
                    className="px-5 py-6 font-sans text-sm text-muted-foreground"
                    colSpan={8}
                  >
                    Tidak ada log yang cocok.
                  </td>
                </tr>
              ) : (
                baris.map((b) => (
                  <tr
                    className="border-b last:border-0 font-sans text-sm text-foreground"
                    key={`${b.waktu}-${b.aksi}`}
                  >
                    <td className="px-5 py-2.5 font-label text-xs text-muted-foreground">
                      {b.waktu}
                    </td>
                    <td className="px-5 py-2.5">{b.aktor}</td>
                    <td className="px-5 py-2.5">{b.aksi}</td>
                    <td className="px-5 py-2.5 text-xs text-muted-foreground">
                      {b.pemicu}
                    </td>
                    <td className="px-5 py-2.5 text-xs text-muted-foreground">
                      {b.validator}
                    </td>
                    <td className="px-5 py-2.5 font-label text-xs tabular-nums">
                      {b.usage}
                    </td>
                    <td className="px-5 py-2.5 font-mono text-xs text-muted-foreground">
                      {b.hash}
                    </td>
                    <td className="px-5 py-2.5">
                      <Badge tone={b.status === 'Disetujui' ? 'emerald' : 'amber'}>
                        {b.status}
                      </Badge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
