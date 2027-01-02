import {
  CheckIcon,
  ClockIcon,
  HistoryIcon,
  MonitorSmartphoneIcon,
  XIcon,
} from 'lucide-react';
import type { OverviewActivity } from '@/lib/api';
import type { Screen } from '@/lib/nav';
import { formatWaktuWIB } from '@/lib/overview-format';

const MAKS_AKTIVITAS = 10;

type Tone = 'success' | 'pending' | 'failed';

function toneDari(status: string): Tone {
  if (status === 'Gagal') return 'failed';
  if (status === 'Menunggu Gate') return 'pending';
  return 'success';
}

const tones = {
  success: {
    icon: CheckIcon,
    style:
      'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
  },
  pending: {
    icon: ClockIcon,
    style: 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
  },
  failed: {
    icon: XIcon,
    style: 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300',
  },
};

function StatusBadge({ status, tone }: { status: string; tone: Tone }) {
  const { icon: Ikon, style } = tones[tone];
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 font-label text-xs ${style}`}
    >
      <Ikon aria-hidden="true" className="size-3" />
      {status}
    </span>
  );
}

export function RecentSyncActivity({
  activities,
  onNavigate,
}: {
  activities: OverviewActivity[];
  onNavigate?: (screen: Screen) => void;
}) {
  const entries = activities.slice(0, MAKS_AKTIVITAS).map((activity) => ({
    id: activity.id,
    time: formatWaktuWIB(activity.created_at, true),
    title: activity.title,
    detail: activity.detail,
    status: activity.status,
    tone: toneDari(activity.status),
  }));

  return (
    <section className="overflow-hidden rounded-lg border bg-card shadow-sm">
      <div className="flex flex-col gap-3 border-b px-5 py-4 lg:px-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="min-w-0 font-title text-base font-semibold tracking-tight text-foreground">
            Aktivitas Sinkronisasi Terbaru
          </h2>
          <button
            className="inline-flex shrink-0 items-center gap-1.5 font-label text-xs text-muted-foreground hover:text-foreground"
            onClick={() => onNavigate?.('desktop-sync')}
            type="button"
          >
            <MonitorSmartphoneIcon aria-hidden="true" className="size-3.5" />
            Kelola sinkron
          </button>
        </div>
        <p className="font-sans text-sm text-muted-foreground">
          {MAKS_AKTIVITAS} kegiatan terakhir: pembaruan data dari komputer toko
          dan persetujuan tindakan oleh pemilik usaha.
        </p>
      </div>

      {entries.length === 0 ? (
        <div className="flex flex-col items-center gap-2 px-5 py-10 text-center">
          <span className="grid size-10 place-items-center rounded-lg border bg-muted/40 text-muted-foreground">
            <HistoryIcon aria-hidden="true" className="size-5" />
          </span>
          <p className="font-title text-sm font-medium text-foreground">
            Belum ada aktivitas
          </p>
          <p className="max-w-sm font-sans text-sm text-muted-foreground">
            Riwayat akan muncul setelah BISA Desktop melakukan sinkronisasi
            pertama.
          </p>
        </div>
      ) : (
        <>
          <ul className="divide-y md:hidden">
            {entries.map((entry) => (
              <li
                className={`flex flex-col gap-1.5 px-5 py-3 ${entry.tone === 'pending' ? 'bg-amber-50/40 dark:bg-amber-950/15' : ''}`}
                key={entry.id}
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="min-w-0 font-title text-sm font-semibold text-foreground">
                    {entry.title}
                  </span>
                  <StatusBadge status={entry.status} tone={entry.tone} />
                </div>
                <p className="break-words font-sans text-sm text-muted-foreground">
                  {entry.detail}
                </p>
                <span className="font-label text-xs tabular-nums text-muted-foreground">
                  {entry.time}
                </span>
              </li>
            ))}
          </ul>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-190 border-collapse text-left">
              <thead>
                <tr className="border-b">
                  <th className="px-5 py-3 font-label text-xs font-normal tracking-wide text-muted-foreground">
                    Aktivitas
                  </th>
                  <th className="px-5 py-3 font-label text-xs font-normal tracking-wide text-muted-foreground">
                    Detail
                  </th>
                  <th className="px-5 py-3 font-label text-xs font-normal tracking-wide text-muted-foreground">
                    Status
                  </th>
                  <th className="px-5 py-3 text-right font-label text-xs font-normal tracking-wide text-muted-foreground">
                    Waktu
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {entries.map((entry) => (
                  <tr
                    className={
                      entry.tone === 'pending'
                        ? 'bg-amber-50/40 hover:bg-amber-50/70 dark:bg-amber-950/15'
                        : 'transition-colors hover:bg-muted/50'
                    }
                    key={entry.id}
                  >
                    <td className="px-5 py-3.5">
                      <span className="font-title text-sm font-semibold text-foreground">
                        {entry.title}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="break-words font-sans text-sm text-muted-foreground">
                        {entry.detail}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={entry.status} tone={entry.tone} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <span className="whitespace-nowrap font-label text-xs tabular-nums text-muted-foreground">
                        {entry.time}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
