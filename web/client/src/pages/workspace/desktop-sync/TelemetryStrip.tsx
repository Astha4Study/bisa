import {
  ClockIcon,
  DatabaseIcon,
  ShieldCheckIcon,
  WifiIcon,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { TelemetryStripSkeleton } from '@/components/skeleton';
import {
  type DesktopSource,
  listDesktopLogs,
  listDesktopSources,
} from '@/lib/auth';

const POLL_INTERVAL_SECONDS = 15;

type DataRingkas = {
  termuat: boolean;
  terhubung: boolean;
  totalBaris: number;
  totalSumber: number;
  sumberAktif: number;
  totalLog: number;
};

function buatMetrics(data: DataRingkas) {
  const format = (nilai: number) =>
    new Intl.NumberFormat('id-ID').format(nilai);
  return [
    {
      label: 'Status Koneksi',
      value: !data.termuat
        ? 'Memuat…'
        : data.terhubung
          ? 'Terhubung'
          : 'Belum terhubung',
      note: data.termuat
        ? `${data.totalSumber} sumber • ${data.totalLog} log sinkron`
        : 'Memuat data akun',
      icon: WifiIcon,
      iconClass: 'text-emerald-600 dark:text-emerald-400',
      noteClass: data.terhubung
        ? 'text-emerald-700 dark:text-emerald-300'
        : 'text-muted-foreground',
    },
    {
      label: 'Total Baris Lokal',
      value: `${format(data.totalBaris)} baris`,
      note: `${data.sumberAktif} sumber file aktif`,
      icon: DatabaseIcon,
      iconClass: 'text-foreground',
      noteClass: 'text-muted-foreground',
    },
    {
      label: 'Interval Polling',
      value: `${POLL_INTERVAL_SECONDS} detik`,
      note: 'Data server disegarkan otomatis',
      icon: ClockIcon,
      iconClass: 'text-muted-foreground',
      noteClass: 'text-muted-foreground',
    },
    {
      label: 'Proteksi Data',
      value: 'Read-Only',
      note: 'Izin baca diatur per sumber',
      icon: ShieldCheckIcon,
      iconClass: 'text-foreground',
      noteClass: 'text-muted-foreground',
    },
  ];
}

export default function TelemetryStrip() {
  const [data, setData] = useState<DataRingkas>({
    termuat: false,
    terhubung: false,
    totalBaris: 0,
    totalSumber: 0,
    sumberAktif: 0,
    totalLog: 0,
  });

  useEffect(() => {
    let aktif = true;
    async function muat() {
      try {
        const [sources, logs] = await Promise.all([
          listDesktopSources(),
          listDesktopLogs(),
        ]);
        if (!aktif) return;
        const berisi = sources.length > 0 || logs.length > 0;
        const totalBaris = sources.reduce(
          (total, item: DesktopSource) => total + (Number(item.rows) || 0),
          0,
        );
        setData({
          termuat: true,
          terhubung: berisi,
          totalBaris,
          totalSumber: sources.length,
          sumberAktif: sources.filter((item) => item.enabled).length,
          totalLog: logs.length,
        });
      } catch {
        if (!aktif) return;
        setData((lama) => ({ ...lama, termuat: true, terhubung: false }));
      }
    }
    void muat();
    const timer = window.setInterval(
      () => void muat(),
      POLL_INTERVAL_SECONDS * 1000,
    );
    const segarkan = () => {
      if (document.visibilityState === 'visible') void muat();
    };
    window.addEventListener('focus', segarkan);
    document.addEventListener('visibilitychange', segarkan);
    return () => {
      aktif = false;
      window.clearInterval(timer);
      window.removeEventListener('focus', segarkan);
      document.removeEventListener('visibilitychange', segarkan);
    };
  }, []);

  if (!data.termuat) return <TelemetryStripSkeleton />;

  const metrics = buatMetrics(data);

  return (
    <section className="overflow-hidden rounded-lg border bg-card shadow-sm">
      <div className="grid grid-cols-1 divide-y sm:grid-cols-2 sm:divide-x sm:divide-y-0 xl:grid-cols-4">
        {metrics.map((metric) => (
          <div className="flex flex-col gap-1 px-4 py-3.5" key={metric.label}>
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-xs text-muted-foreground">
                {metric.label}
              </span>
              <metric.icon
                aria-hidden="true"
                className={`size-4 ${metric.iconClass}`}
              />
            </div>
            <span className="font-title text-sm font-semibold text-foreground">
              {metric.value}
            </span>
            <span className={`font-label text-xs ${metric.noteClass}`}>
              {metric.note}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
