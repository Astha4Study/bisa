import {
  DatabaseIcon,
  FolderPlusIcon,
  LinkIcon,
  RefreshCwIcon,
  TableIcon,
  WifiIcon,
} from 'lucide-react';
import { useState } from 'react';
import { ButtonSecondary } from '@/components/pixel-button';
import { Badge, Card, CardHeader } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { permissionsFor, type PeranAktif } from '@/lib/rbac';

interface Sumber {
  name: string;
  folder: string;
  kind: string;
  schema: string;
  count: string;
  icon: typeof DatabaseIcon;
  status: 'Aktif / Watching' | 'Tersinkron' | 'Dibatasi Policy';
}

const sumberAwal: Sumber[] = [
  {
    name: 'kasir_umkm.db',
    folder: 'C:\\BISA\\pos\\',
    kind: 'SQLite POS Utama',
    schema: 'tbl_transaksi, tbl_item',
    count: '1.420 baris',
    icon: DatabaseIcon,
    status: 'Aktif / Watching',
  },
  {
    name: 'laporan_penjualan.xlsx',
    folder: 'D:\\Toko\\Rekap\\',
    kind: 'Rekap Penjualan Excel',
    schema: 'Sheet: Harian, Stok',
    count: '312 baris',
    icon: TableIcon,
    status: 'Tersinkron',
  },
  {
    name: 'faktur_pemasok.db',
    folder: 'C:\\BISA\\faktur\\',
    kind: 'Database Tagihan',
    schema: 'tbl_tagihan, tbl_vendor',
    count: '89 faktur',
    icon: DatabaseIcon,
    status: 'Dibatasi Policy',
  },
];

const telemetri = [
  { label: 'Baris Terbaca', value: '1.821' },
  { label: 'Token Terpakai', value: '1,24 jt' },
  { label: 'Ukuran Transfer', value: '412 KB' },
  { label: 'Latensi Bridge', value: '38 ms' },
];

const riwayatSync = [
  {
    waktu: '16:30 WIB',
    sumber: 'kasir_umkm.db',
    baris: '1.420',
    status: 'Berhasil',
    pesan: '—',
  },
  {
    waktu: '16:10 WIB',
    sumber: 'laporan_penjualan.xlsx',
    baris: '312',
    status: 'Berhasil',
    pesan: '—',
  },
  {
    waktu: '15:55 WIB',
    sumber: 'faktur_pemasok.db',
    baris: '89',
    status: 'Ditahan',
    pesan: 'Dibatasi Policy (read-only)',
  },
];

export function DesktopSync({ role }: { role: PeranAktif }) {
  const izin = permissionsFor(role);
  const [aktif, setAktif] = useState<Record<string, boolean>>(
    Object.fromEntries(sumberAwal.map((s) => [s.name, true])),
  );

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-md border bg-muted/40">
              <LinkIcon className="size-4 text-muted-foreground" />
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="font-title text-sm font-semibold text-foreground">
                Desktop Agent Bridge
              </span>
              <span className="font-sans text-xs text-muted-foreground">
                Jembatan agen desktop ↔ Backend &amp; Governance
              </span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Badge tone="emerald">
              <WifiIcon className="size-3" />
              Terhubung
            </Badge>
            <span className="font-label text-xs text-muted-foreground">
              latensi 38 ms • v0.1.0
            </span>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {telemetri.map((t) => (
          <Card className="px-4 py-4 sm:px-5" key={t.label}>
            <span className="font-label text-xs text-muted-foreground">
              {t.label}
            </span>
            <p className="font-title text-fluid-metric font-bold text-foreground tabular-nums">
              {t.value}
            </p>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader
          action={
            <ButtonSecondary
              disabled={!izin.canManageLocalSources}
              type="button"
            >
              <FolderPlusIcon className="size-4" />
              Tambah Folder
            </ButtonSecondary>
          }
          subtitle="Centang sumber data yang diizinkan untuk dibaca oleh agen BISA."
          title="Sumber Database & Folder Lokal"
        />
        {!izin.canManageLocalSources ? (
          <p className="border-b bg-amber-50 px-4 py-2.5 font-sans text-xs text-amber-800 sm:px-5 dark:bg-amber-950/40 dark:text-amber-300">
            Hanya admin yang dapat mengubah izin sumber lokal.
          </p>
        ) : null}
        <div className="flex flex-col divide-y">
          {sumberAwal.map((s) => {
            const Icon = s.icon;
            return (
              <div
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5"
                key={s.name}
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <Checkbox
                    checked={aktif[s.name]}
                    disabled={!izin.canManageLocalSources}
                    label={s.name}
                    onChange={(e) =>
                      setAktif((p) => ({ ...p, [s.name]: e.target.checked }))
                    }
                  />
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="font-label text-xs break-all text-muted-foreground">
                      {s.folder}
                    </span>
                    <span className="font-sans text-xs break-words text-muted-foreground">
                      {s.kind} •{' '}
                      <span className="font-mono break-all">{s.schema}</span> •{' '}
                      {s.count}
                    </span>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Icon className="size-4 text-muted-foreground" />
                  <Badge
                    tone={
                      s.status === 'Aktif / Watching'
                        ? 'emerald'
                        : s.status === 'Tersinkron'
                          ? 'blue'
                          : 'amber'
                    }
                  >
                    {s.status}
                  </Badge>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <Card>
        <CardHeader
          action={
            <span className="inline-flex items-center gap-1.5 font-label text-xs text-muted-foreground">
              <RefreshCwIcon className="size-3.5" />
              Auto-refresh 30 dtk
            </span>
          }
          subtitle="Log sinkronisasi terbaru dari perangkat ini."
          title="Sinkronisasi Terbaru"
        />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left">
            <thead>
              <tr className="border-b font-label text-xs text-muted-foreground">
                <th className="px-5 py-2 font-normal">Waktu</th>
                <th className="px-5 py-2 font-normal">Sumber</th>
                <th className="px-5 py-2 font-normal">Jumlah Baris</th>
                <th className="px-5 py-2 font-normal">Status</th>
                <th className="px-5 py-2 font-normal">Pesan</th>
              </tr>
            </thead>
            <tbody>
              {riwayatSync.map((r) => (
                <tr
                  className="border-b last:border-0 font-sans text-sm text-foreground"
                  key={`${r.waktu}-${r.sumber}`}
                >
                  <td className="px-5 py-2.5 font-label text-xs text-muted-foreground">
                    {r.waktu}
                  </td>
                  <td className="px-5 py-2.5 font-mono text-xs">{r.sumber}</td>
                  <td className="px-5 py-2.5 tabular-nums">{r.baris}</td>
                  <td className="px-5 py-2.5">
                    <Badge tone={r.status === 'Berhasil' ? 'emerald' : 'amber'}>
                      {r.status}
                    </Badge>
                  </td>
                  <td className="px-5 py-2.5 text-xs text-muted-foreground">
                    {r.pesan}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
