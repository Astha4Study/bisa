import { ClockIcon, DatabaseIcon, ShieldCheckIcon, WifiIcon } from 'lucide-react';

const metrics = [
  {
    label: 'Status Koneksi',
    value: 'Terhubung',
    note: 'Uptime 99.8% hari ini',
    icon: WifiIcon,
    iconClass: 'text-emerald-600 dark:text-emerald-400',
    noteClass: 'text-emerald-700 dark:text-emerald-300',
  },
  {
    label: 'Total Baris Lokal',
    value: '1,821 baris',
    note: '3 sumber file aktif',
    icon: DatabaseIcon,
    iconClass: 'text-foreground',
    noteClass: 'text-muted-foreground',
  },
  {
    label: 'Interval Polling',
    value: '60 detik',
    note: 'Hemat CPU & RAM (<80 MB)',
    icon: ClockIcon,
    iconClass: 'text-muted-foreground',
    noteClass: 'text-muted-foreground',
  },
  {
    label: 'Proteksi Data',
    value: 'Read-Only',
    note: 'Enkripsi AES-256 lokal',
    icon: ShieldCheckIcon,
    iconClass: 'text-foreground',
    noteClass: 'text-muted-foreground',
  },
];

export default function TelemetryStrip() {
  return (
    <section className="overflow-hidden rounded-lg border bg-card shadow-sm">
      <div className="grid grid-cols-1 divide-y sm:grid-cols-2 sm:divide-x sm:divide-y-0 xl:grid-cols-4">
        {metrics.map((metric) => (
          <div
            className="flex flex-col gap-1 px-4 py-3.5"
            key={metric.label}
          >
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
