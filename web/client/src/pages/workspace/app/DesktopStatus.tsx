import { HardDriveIcon, MonitorSmartphoneIcon } from 'lucide-react';
import { Link } from '@/components/link';
import type { OverviewDesktop } from '@/lib/auth';
import { formatJumlah, formatWaktuWIB } from './overview-data';

export default function DesktopStatus({
  desktop,
}: {
  desktop: OverviewDesktop | null;
}) {
  const total = desktop?.sources_total ?? 0;
  const aktif = desktop?.sources_active ?? 0;
  const baris = desktop?.rows_total ?? 0;
  const terakhir = desktop?.last_sync_at ?? null;
  const badge =
    total === 0
      ? 'Belum ada'
      : aktif === total
        ? 'Aktif'
        : `${aktif} / ${total} aktif`;

  return (
    <section className="flex h-full flex-col justify-between gap-4 rounded-lg border bg-card p-5 shadow-sm lg:col-span-5 lg:p-6">
      <div className="flex flex-col gap-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-title text-base font-semibold tracking-tight text-foreground">
            Status BISA Desktop
          </h2>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 ${
              total > 0
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                : 'bg-muted text-muted-foreground'
            }`}
          >
            <span
              aria-hidden="true"
              className={`size-1.5 rounded-full ${
                total > 0 ? 'bg-emerald-500' : 'bg-current opacity-60'
              }`}
            />
            <span className="font-label text-xs">{badge}</span>
          </span>
        </div>

        {total === 0 ? (
          <div className="rounded-md border border-dashed bg-muted/30 px-4 py-6 text-center">
            <p className="font-sans text-sm font-medium text-foreground">
              Belum ada sumber desktop
            </p>
            <p className="mt-1 font-sans text-xs text-muted-foreground">
              Buka BISA Desktop dan tambahkan folder atau database lokal.
              Ringkasan sinkronisasi akan tampil di sini.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2 font-sans text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">
                Sumber lokal terbaca
              </span>
              <span className="font-label text-xs tabular-nums text-foreground">
                {aktif} / {total}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">
                Total baris tersinkron
              </span>
              <span className="font-label text-xs tabular-nums text-foreground">
                {formatJumlah(baris)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Sinkron terakhir</span>
              <span className="text-right font-label text-xs text-foreground">
                {formatWaktuWIB(terakhir, true)}
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <span className="inline-flex items-center gap-2 font-label text-xs text-muted-foreground">
          <HardDriveIcon aria-hidden="true" className="size-4" />
          Ringkasan server BISA Desktop
        </span>
        <Link
          className="inline-flex items-center gap-1.5 font-label text-xs text-blue-700 hover:underline dark:text-blue-300"
          to="/workspace/desktop-sync"
        >
          <MonitorSmartphoneIcon aria-hidden="true" className="size-3.5" />
          Kelola Folder &amp; Database
        </Link>
      </div>
    </section>
  );
}
