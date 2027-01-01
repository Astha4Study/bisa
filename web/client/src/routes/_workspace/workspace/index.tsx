import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { getOverview, type OverviewData, type OverviewRange } from '@/lib/auth';
import DailyUsage from '@/pages/workspace/app/DailyUsage';
import DesktopStatus from '@/pages/workspace/app/DesktopStatus';
import RecentSyncActivity from '@/pages/workspace/app/RecentSyncActivity';
import SegmentedMetrics from '@/pages/workspace/app/SegmentedMetrics';
import { WorkspaceHero } from '@/pages/workspace/app/WorkspaceHero';

export const Route = createFileRoute('/_workspace/workspace/')({
  component: RouteComponent,
});

function pesanGalat(error: unknown): string {
  return error instanceof Error && error.message
    ? error.message
    : 'Gagal memuat data overview.';
}

function RouteComponent() {
  const [range, setRange] = useState<OverviewRange>('7d');
  const [data, setData] = useState<OverviewData | null>(null);
  const [memuat, setMemuat] = useState(true);
  const [menyegarkan, setMenyegarkan] = useState(false);
  const [galat, setGalat] = useState('');
  const [percobaan, setPercobaan] = useState(0);
  const dataRef = useRef<OverviewData | null>(null);
  dataRef.current = data;

  useEffect(() => {
    let aktif = true;
    // `percobaan` sengaja menjadi dependency untuk memicu muat ulang manual.
    void percobaan;
    const punyaDataSama = dataRef.current?.range === range;
    if (punyaDataSama && dataRef.current) {
      setMenyegarkan(true);
    } else {
      setMemuat(true);
      setData(null);
    }
    setGalat('');

    void getOverview(range)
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
  }, [range, percobaan]);

  useEffect(() => {
    const segarkan = () => {
      if (document.visibilityState === 'visible') {
        setPercobaan((nilai) => nilai + 1);
      }
    };
    const timer = window.setInterval(segarkan, 60_000);
    window.addEventListener('focus', segarkan);
    document.addEventListener('visibilitychange', segarkan);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', segarkan);
      document.removeEventListener('visibilitychange', segarkan);
    };
  }, []);

  const muatAwal = memuat && !data;

  return (
    <div className="flex flex-col gap-4">
      <WorkspaceHero
        loading={muatAwal}
        onRangeChange={setRange}
        overview={data}
        range={range}
        refreshing={menyegarkan}
      />

      {galat && !data ? (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 font-sans text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
          role="alert"
        >
          <span>{galat}</span>
          <button
            className="rounded border border-red-300 bg-background px-3 py-1 font-label text-xs text-red-700 hover:bg-red-100 dark:border-red-800 dark:text-red-200 dark:hover:bg-red-950"
            onClick={() => setPercobaan((nilai) => nilai + 1)}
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
          <span>
            Gagal menyegarkan data: {galat} Menampilkan data terakhir.
          </span>
          <button
            className="rounded border border-amber-300 bg-background px-3 py-1 font-label text-xs text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:text-amber-200 dark:hover:bg-amber-950"
            onClick={() => setPercobaan((nilai) => nilai + 1)}
            type="button"
          >
            Coba lagi
          </button>
        </div>
      ) : null}

      {muatAwal ? (
        <div className="flex flex-col gap-3" role="status">
          <div className="h-28 animate-pulse rounded-lg border bg-muted/40" />
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="h-64 animate-pulse rounded-lg border bg-muted/40 lg:col-span-7" />
            <div className="h-64 animate-pulse rounded-lg border bg-muted/40 lg:col-span-5" />
          </div>
          <span className="font-sans text-sm text-muted-foreground">
            Memuat data overview...
          </span>
        </div>
      ) : galat && !data ? null : (
        <>
          <SegmentedMetrics data={data} />
          <main className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
            <DailyUsage data={data} />
            <DesktopStatus desktop={data?.desktop ?? null} />
          </main>
          <RecentSyncActivity activities={data?.recent_activity ?? []} />
        </>
      )}
    </div>
  );
}
