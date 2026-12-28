import { useId } from 'react';
import {
  ArrowRightIcon,
  FolderOpenIcon,
  ShieldCheckIcon,
  WalletIcon,
} from 'lucide-react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { Screen } from '@/lib/nav';
import { cn } from '@/lib/utils';

// Data contoh (total 1.284). Ganti dengan data asli dari API.
const executions = [
  { day: 'Sen', tasks: 128 },
  { day: 'Sel', tasks: 160 },
  { day: 'Rab', tasks: 145 },
  { day: 'Kam', tasks: 205 },
  { day: 'Jum', tasks: 188 },
  { day: 'Sab', tasks: 222 },
  { day: 'Min', tasks: 236 },
];

function ExecutionSparkline() {
  const gradientId = `tasks-${useId().replace(/:/g, '')}`;

  return (
    <div className="h-10 w-28 shrink-0">
      <ResponsiveContainer height="100%" width="100%">
        <AreaChart
          accessibilityLayer
          data={executions}
          margin={{ top: 4, right: 4, bottom: 2, left: 4 }}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#2563EB" stopOpacity={0.3} />
              <stop offset="100%" stopColor="#2563EB" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis dataKey="day" hide />
          <YAxis hide domain={['dataMin - 30', 'dataMax']} />
          <Tooltip
            allowEscapeViewBox={{ x: true, y: true }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              return (
                <div className="rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs shadow-xl">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted-foreground">Tugas</span>
                    <span className="font-mono font-medium tabular-nums text-foreground">
                      {Number(payload[0]?.value ?? 0).toLocaleString('id-ID')}
                    </span>
                  </div>
                </div>
              );
            }}
            cursor={false}
            wrapperStyle={{ zIndex: 10 }}
          />
          <Area
            activeDot={{ r: 3 }}
            dataKey="tasks"
            dot={false}
            fill={`url(#${gradientId})`}
            stroke="#2563EB"
            strokeWidth={2}
            type="monotone"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SegmentedMetrics({
  onNavigate,
}: {
  onNavigate?: (screen: Screen) => void;
}) {
  return (
    <section className="overflow-hidden rounded-lg border bg-card shadow-sm">
      <div className="grid grid-cols-1 divide-y sm:grid-cols-2 sm:divide-x sm:divide-y-0 xl:grid-cols-4">
        <div className="flex flex-col justify-between gap-2 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-xs text-muted-foreground">
              Eksekusi Agen
            </span>
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-label text-xs tabular-nums text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
              +14%
            </span>
          </div>
          <div className="flex items-end justify-between gap-2">
            <span className="whitespace-nowrap font-title text-lg font-extrabold tabular-nums text-foreground">
              1,284 tugas
            </span>
            <ExecutionSparkline />
          </div>
          <span className="font-label text-xs tabular-nums text-muted-foreground">
            Rata-rata 183 tugas/hari
          </span>
        </div>

        <div className="flex flex-col justify-between gap-2 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-xs text-muted-foreground">
              Biaya AI
            </span>
            <span className="whitespace-nowrap rounded-full bg-muted px-2 py-0.5 font-label text-xs text-muted-foreground">
              Pay-As-You-Go
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="whitespace-nowrap font-title text-lg font-extrabold tabular-nums text-foreground">
              Rp 48.200
            </span>
            <WalletIcon aria-hidden="true" className="size-4 shrink-0" />
          </div>
          <span className="font-label text-xs tabular-nums text-muted-foreground">
            320K tok • Rp 150 / 1K tok
          </span>
        </div>

        <div className="flex flex-col justify-between gap-2 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-xs text-muted-foreground">
              Data Lokal
            </span>
            <span className="whitespace-nowrap rounded-full bg-emerald-50 px-2 py-0.5 font-label text-xs text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
              Read-Only
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="whitespace-nowrap font-title text-lg font-extrabold tabular-nums text-foreground">
              3 Sumber
            </span>
            <FolderOpenIcon aria-hidden="true" className="size-4 shrink-0" />
          </div>
          <span className="font-label text-xs tabular-nums text-muted-foreground">
            1,821 baris tersinkron
          </span>
        </div>

        <button
          className={cn(
            'flex flex-col justify-between gap-2 p-4 text-left transition-colors',
            'bg-amber-50/40 hover:bg-amber-50/70 dark:bg-amber-950/20 dark:hover:bg-amber-950/30',
          )}
          onClick={() => onNavigate?.('approval-gate')}
          type="button"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-xs text-amber-700 dark:text-amber-300">
              Validasi Owner
            </span>
            <span className="whitespace-nowrap rounded-full bg-amber-100 px-2 py-0.5 font-label text-xs text-amber-700 dark:bg-amber-900 dark:text-amber-200">
              Approval Gate
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="whitespace-nowrap font-title text-lg font-extrabold tabular-nums text-foreground">
              2 Pending
            </span>
            <ShieldCheckIcon
              aria-hidden="true"
              className="size-4 shrink-0 text-amber-700 dark:text-amber-300"
            />
          </div>
          <span className="inline-flex items-center gap-1 font-label text-xs text-amber-700 dark:text-amber-300">
            Tinjau dengan PIN
            <ArrowRightIcon aria-hidden="true" className="size-3.5" />
          </span>
        </button>
      </div>
    </section>
  );
}
