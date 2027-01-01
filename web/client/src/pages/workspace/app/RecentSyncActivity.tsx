import { HistoryIcon } from 'lucide-react';
import type { OverviewActivity } from '@/lib/auth';
import { cn } from '@/lib/utils';
import { formatWaktuWIB } from './overview-data';

export default function RecentSyncActivity({
  activities,
}: {
  activities: OverviewActivity[];
}) {
  return (
    <section className="overflow-hidden rounded-lg border bg-card shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/40 px-5 py-4 lg:px-6">
        <div className="flex items-center gap-2.5">
          <HistoryIcon
            aria-hidden="true"
            className="size-4 text-muted-foreground"
          />
          <h2 className="font-title text-base font-medium tracking-tight text-foreground">
            Aktivitas Sinkronisasi Terbaru
          </h2>
        </div>
        <span className="font-label text-xs text-muted-foreground">
          {activities.length} aktivitas
        </span>
      </div>

      {activities.length === 0 ? (
        <div className="px-5 py-6 font-sans text-sm text-muted-foreground lg:px-6">
          Belum ada aktivitas sinkronisasi.
        </div>
      ) : (
        <div className="flex flex-col divide-y">
          {activities.map((activity) => (
            <div
              className="flex flex-wrap items-start justify-between gap-2 px-5 py-3 lg:px-6"
              key={activity.id}
            >
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="font-label text-xs tabular-nums text-muted-foreground">
                  {formatWaktuWIB(activity.created_at, true)}
                </span>
                <span className="font-sans text-sm text-foreground">
                  {activity.title}
                </span>
                <span className="font-sans text-xs text-muted-foreground">
                  {activity.detail}
                </span>
              </div>
              <span
                className={cn(
                  'shrink-0 rounded-full px-2.5 py-0.5 font-label text-xs',
                  activity.status === 'Berhasil'
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                    : 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-200',
                )}
              >
                {activity.status}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
