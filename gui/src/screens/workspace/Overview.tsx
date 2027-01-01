import { useCallback, useEffect, useRef, useState } from 'react';
import { ClockIcon, HardDriveIcon } from 'lucide-react';
import warungIllustration from '@/assets/illustration/warung-illustration.png';
import { Badge, Card, CardHeader } from '@/components/ui/card';
import { overviewRequest, type ApiSession, type OverviewData, type OverviewRange } from '@/lib/api';
import type { Screen } from '@/lib/nav';
import {
  formatJumlah,
  formatToken,
  formatWaktuWIB,
  OVERVIEW_PERIODS,
} from '@/lib/overview-format';
import { useNamaPerangkat } from '@/lib/perangkat';
import { type PeranAktif, roleLabel } from '@/lib/rbac';
import { DailyUsage } from './DailyUsage';
import { DatabaseSources } from './DatabaseSources';
import { SegmentedMetrics } from './SegmentedMetrics';

interface OverviewProps {
  namaUsaha: string;
  role: PeranAktif;
  session?: ApiSession | null;
  onNavigate?: (screen: Screen) => void;
}

function pesanGalat(error: unknown): string {
  return error instanceof Error && error.message
    ? error.message
    : 'Gagal memuat data overview.';
}

export function Overview({ namaUsaha, role, session = null, onNavigate }: OverviewProps) {
  const namaPerangkat = useNamaPerangkat();
  const bolehAkses = role === 'owner' && session !== null;

  const [range, setRange] = useState<OverviewRange>('7d');
  const [data, setData] = useState<OverviewData | null>(null);
  const [memuat, setMemuat] = useState(false);
  const [menyegarkan, setMenyegarkan] = useState(false);
  const [galat, setGalat] = useState('');
  const [percobaan, setPercobaan] = useState(0);
  const dataRef = useRef<OverviewData | null>(null);
  dataRef.current = data;

  useEffect(() => {
    if (!bolehAkses) return;
    let aktif = true;
    const punyaDataSama = dataRef.current?.range === range;
    if (punyaDataSama && dataRef.current) {
      setMenyegarkan(true);
    } else {
      setMemuat(true);
      setData(null);
    }
    setGalat('');

    void overviewRequest(range)
      .then((hasil) => {
        if (!aktif) return;
        setData(hasil);
        setMemuat(false);
        setMenyegarkan(false);
      })
      .catch((error: unknown) => {
        if (!aktif) return;
        setGalat(pesanGalat(error));
        setMemuat(false);
        setMenyegarkan(false);
      });

    return () => {
      aktif = false;
    };
  }, [bolehAkses, range, percobaan]);

  useEffect(() => {
    if (!bolehAkses) return;
    const segarkan = () => {
      if (document.visibilityState === 'visible') {
        setPercobaan((nilai) => nilai + 1);
      }
    };
    const interval = window.setInterval(segarkan, 60_000);
    window.addEventListener('focus', segarkan);
    document.addEventListener('visibilitychange', segarkan);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', segarkan);
      document.removeEventListener('visibilitychange', segarkan);
    };
  }, [bolehAkses]);

  const coba = useCallback(() => {
    setPercobaan((nilai) => nilai + 1);
  }, []);

  if (role !== 'owner' || !session) {
    return (
      <Card>
        <CardHeader
          subtitle="Pemakaian AI dan biaya workspace hanya tersedia untuk Owner/Admin."
          title="Overview & Usage tidak tersedia"
        />
        <div className="px-4 pb-5 font-sans text-sm text-muted-foreground sm:px-5">
          {session
            ? 'Peran Anda tidak memiliki akses ke data penggunaan seluruh workspace.'
            : 'Masuk ke backend untuk melihat pemakaian dan biaya AI workspace.'}
        </div>
      </Card>
    );
  }

  const memuatAwal = memuat && !data;

  return (
    <div className="flex flex-col gap-5">
      <section className="relative overflow-hidden rounded-lg border bg-card shadow-sm">
        <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
          <div className="relative z-10 flex flex-col justify-center gap-4 p-6 lg:col-span-7 lg:p-7">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="emerald">Data lokal &amp; aman</Badge>
              {data ? <Badge tone="blue">Data nyata</Badge> : null}
              <Badge tone="slate">Peran: {roleLabel(role)}</Badge>
              <Badge tone="emerald">Terhubung ke backend</Badge>
            </div>
            <h1 className="wrap-break-word font-title text-fluid-page font-semibold tracking-tight text-foreground">
              {namaUsaha}
            </h1>
            <p className="max-w-xl font-sans text-sm text-muted-foreground">
              Ringkasan pemakaian agen AI dan sinkronisasi data lokal untuk operasional
              harian UMKM.
            </p>
            <div className="flex flex-wrap items-center gap-2 font-label text-xs text-muted-foreground">
              <ClockIcon className="size-3.5" />
              {data
                ? `Diperbarui ${formatWaktuWIB(data.generated_at)} • ${namaPerangkat}`
                : memuatAwal
                  ? 'Memuat data overview...'
                  : `Belum ada data • ${namaPerangkat}`}
              {menyegarkan ? <span>• Menyegarkan...</span> : null}
            </div>
          </div>
          <div className="relative min-h-65 overflow-hidden border-t bg-muted/40 lg:col-span-5 lg:border-t-0 lg:border-l">
            <img
              alt="Ilustrasi pixel art warung BISA: robot agen AI di samping mesin kasir dan rak produk"
              className="absolute inset-0 size-full object-cover object-center [image-rendering:pixelated]"
              height={880}
              src={warungIllustration}
              width={1176}
            />
            {data ? (
              <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-sm border bg-card/95 px-2.5 py-1 shadow-sm">
                  <span aria-hidden="true" className="size-2 rounded-full bg-blue-600" />
                  <span className="font-label text-xs tabular-nums text-foreground">
                    {formatToken(data.summary.tokens_total)} terpakai
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-sm border bg-card/95 px-2.5 py-1 shadow-sm">
                  <span aria-hidden="true" className="size-2 rounded-full bg-emerald-500" />
                  <span className="font-label text-xs tabular-nums text-foreground">
                    {formatJumlah(data.summary.requests)} panggilan AI
                  </span>
                </span>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-md border bg-card p-0.5" role="group" aria-label="Rentang waktu overview">
          {OVERVIEW_PERIODS.map((periode) => (
            <button
              aria-pressed={range === periode.id}
              className={
                range === periode.id
                  ? 'rounded-sm bg-muted px-3 py-1.5 font-label text-xs font-medium text-foreground'
                  : 'rounded-sm px-3 py-1.5 font-label text-xs text-muted-foreground hover:text-foreground'
              }
              key={periode.id}
              onClick={() => setRange(periode.id)}
              type="button"
            >
              {periode.label}
            </button>
          ))}
        </div>
        <span className="font-label text-[11px] text-muted-foreground">
          Zona waktu Asia/Jakarta (WIB) • Estimasi biaya berdasarkan harga model di server
        </span>
      </div>

      {galat && !data ? (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 font-sans text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
          role="alert"
        >
          <span>{galat}</span>
          <button
            className="rounded border border-red-300 bg-background px-3 py-1 font-label text-xs text-red-700 hover:bg-red-100 dark:border-red-800 dark:text-red-200 dark:hover:bg-red-950"
            onClick={coba}
            type="button"
          >
            Coba lagi
          </button>
        </div>
      ) : null}

      {galat && data ? (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 font-sans text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200"
          role="alert"
        >
          <span>Gagal menyegarkan data: {galat} Menampilkan data terakhir.</span>
          <button
            className="rounded border border-amber-300 bg-background px-3 py-1 font-label text-xs text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:text-amber-200 dark:hover:bg-amber-950"
            onClick={coba}
            type="button"
          >
            Coba lagi
          </button>
        </div>
      ) : null}

      {memuatAwal ? (
        <div className="flex flex-col gap-3" role="status">
          <div className="h-28 animate-pulse rounded-lg border bg-muted/40" />
          <div className="grid gap-5 lg:grid-cols-12">
            <div className="h-64 animate-pulse rounded-lg border bg-muted/40 lg:col-span-7" />
            <div className="h-64 animate-pulse rounded-lg border bg-muted/40 lg:col-span-5" />
          </div>
          <span className="font-sans text-sm text-muted-foreground">Memuat data overview...</span>
        </div>
      ) : galat && !data ? null : (
        <>
          <SegmentedMetrics data={data} />
          <main className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
            <DailyUsage data={data} />
            <DatabaseSources role={role} onNavigate={onNavigate} />
          </main>

          <div className="grid gap-5 md:grid-cols-2">
            <Card>
              <CardHeader
                subtitle="Status BISA Desktop dan sinkronisasi server."
                title="Desktop Status"
              />
              <div className="flex flex-col gap-2 px-4 py-4 font-sans text-sm sm:px-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Sumber lokal terbaca</span>
                  <span className="font-label text-xs tabular-nums text-foreground">
                    {data?.desktop.sources_active ?? 0} / {data?.desktop.sources_total ?? 0}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Total baris tersinkron</span>
                  <span className="font-label text-xs tabular-nums text-foreground">
                    {formatJumlah(data?.desktop.rows_total ?? 0)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Sinkron terakhir</span>
                  <span className="text-right font-label text-xs text-foreground">
                    {formatWaktuWIB(data?.desktop.last_sync_at, true)}
                  </span>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <HardDriveIcon className="size-4 text-muted-foreground" />
                  <span className="font-label text-xs text-muted-foreground">
                    {namaPerangkat} • Terhubung ke backend
                  </span>
                </div>
              </div>
            </Card>

            <Card>
              <CardHeader
                subtitle="Aktivitas sinkronisasi desktop terbaru dari server."
                title="Aktivitas Terbaru"
              />
              <div className="flex flex-col divide-y">
                {data && data.recent_activity.length > 0 ? (
                  data.recent_activity.map((aktivitas) => (
                    <div
                      className="flex items-start justify-between gap-2 px-4 py-2.5 sm:px-5"
                      key={aktivitas.id}
                    >
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <span className="font-label text-xs text-muted-foreground">
                          {formatWaktuWIB(aktivitas.created_at, true)}
                        </span>
                        <span className="font-sans text-sm text-foreground">
                          {aktivitas.title}
                        </span>
                        <span className="font-sans text-xs text-muted-foreground">
                          {aktivitas.detail}
                        </span>
                      </div>
                      <Badge
                        className="shrink-0"
                        tone={aktivitas.status === 'Berhasil' ? 'emerald' : 'amber'}
                      >
                        {aktivitas.status}
                      </Badge>
                    </div>
                  ))
                ) : (
                  <div className="px-4 py-5 font-sans text-sm text-muted-foreground sm:px-5">
                    Belum ada aktivitas sinkronisasi.
                  </div>
                )}
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
