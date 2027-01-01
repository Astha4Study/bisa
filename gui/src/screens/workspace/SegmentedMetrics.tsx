import { useId } from 'react';
import { FolderOpenIcon, ShieldCheckIcon, WalletIcon } from 'lucide-react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { OverviewDaily, OverviewData } from '@/lib/api';
import {
  formatJumlah,
  formatRupiah,
  formatToken,
  labelTanggalSumbu,
  persenPerubahan,
  tingkatKeberhasilan,
} from '@/lib/overview-format';

function PanggilanSparkline({ daily }: { daily: OverviewDaily[] }) {
  const gradientId = `panggilan-${useId().replace(/:/g, '')}`;
  if (daily.length === 0) return <div className="h-10 w-28 shrink-0" />;

  const executions = daily.map((item) => ({
    day: labelTanggalSumbu(item.date),
    requests: item.requests,
  }));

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
          <YAxis hide domain={[0, 'dataMax + 1']} />
          <Tooltip
            allowEscapeViewBox={{ x: true, y: true }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              return (
                <div className="rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs shadow-xl">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted-foreground">Panggilan AI</span>
                    <span className="font-mono font-medium tabular-nums text-foreground">
                      {formatJumlah(Number(payload[0]?.value ?? 0))}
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
            dataKey="requests"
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

function BadgeMetric({
  children,
  tone = 'muted',
}: {
  children: React.ReactNode;
  tone?: 'muted' | 'emerald' | 'amber';
}) {
  return (
    <span
      className={
        tone === 'emerald'
          ? 'whitespace-nowrap rounded-full bg-emerald-50 px-2 py-0.5 font-label text-xs tabular-nums text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
          : tone === 'amber'
            ? 'whitespace-nowrap rounded-full bg-amber-100 px-2 py-0.5 font-label text-xs tabular-nums text-amber-700 dark:bg-amber-900 dark:text-amber-200'
            : 'whitespace-nowrap rounded-full bg-muted px-2 py-0.5 font-label text-xs tabular-nums text-muted-foreground'
      }
    >
      {children}
    </span>
  );
}

export function SegmentedMetrics({
  data,
}: {
  data?: OverviewData | null;
}) {
  const summary = data?.summary;
  const desktop = data?.desktop;
  const requests = summary?.requests ?? 0;
  const errors = summary?.errors ?? 0;
  const cost = summary?.cost_idr ?? 0;
  const tokensTotal = summary?.tokens_total ?? 0;
  const avgRequests = summary?.avg_requests_per_day ?? 0;
  const avgCost = summary?.avg_cost_per_day ?? 0;
  const unpricedRequests = summary?.unpriced_requests ?? 0;
  const sourcesActive = desktop?.sources_active ?? 0;
  const sourcesTotal = desktop?.sources_total ?? 0;
  const rowsTotal = desktop?.rows_total ?? 0;
  const successRate = tingkatKeberhasilan(summary);
  const perubahan = persenPerubahan(requests, summary?.previous.requests ?? 0);
  const naik = (summary?.previous.requests ?? 0) > 0 && requests >= (summary?.previous.requests ?? 0);

  return (
    <section className="overflow-hidden rounded-lg border bg-card shadow-sm">
      <div className="grid grid-cols-1 divide-y sm:grid-cols-2 sm:divide-x sm:divide-y-0 xl:grid-cols-4">
        <div className="flex flex-col justify-between gap-2 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-xs text-muted-foreground">
              Panggilan AI
            </span>
            <BadgeMetric tone={naik ? 'emerald' : 'muted'}>{perubahan}</BadgeMetric>
          </div>
          <div className="flex items-end justify-between gap-2">
            <span className="whitespace-nowrap font-title text-lg font-extrabold tabular-nums text-foreground">
              {formatJumlah(requests)} panggilan
            </span>
            <PanggilanSparkline daily={data?.daily ?? []} />
          </div>
          <span className="font-label text-xs tabular-nums text-muted-foreground">
            Rata-rata{' '}
            {avgRequests.toLocaleString('id-ID', { maximumFractionDigits: 1 })}{' '}
            panggilan/hari
          </span>
        </div>

        <div className="flex flex-col justify-between gap-2 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-xs text-muted-foreground">
              Estimasi Biaya AI
            </span>
            <BadgeMetric>Estimasi</BadgeMetric>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="whitespace-nowrap font-title text-lg font-extrabold tabular-nums text-foreground">
              {formatRupiah(cost)}
            </span>
            <WalletIcon aria-hidden="true" className="size-4 shrink-0" />
          </div>
          <span className="font-label text-xs tabular-nums text-muted-foreground">
            {formatToken(tokensTotal)} • {formatRupiah(avgCost)}/hari
          </span>
          {unpricedRequests > 0 ? (
            <span className="font-label text-[11px] text-amber-700 dark:text-amber-300">
              Biaya belum mencakup {formatJumlah(unpricedRequests)} panggilan
              tanpa harga model.
            </span>
          ) : null}
        </div>

        <div className="flex flex-col justify-between gap-2 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-xs text-muted-foreground">
              Data Lokal
            </span>
            <BadgeMetric tone="emerald">Read-Only</BadgeMetric>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="whitespace-nowrap font-title text-lg font-extrabold tabular-nums text-foreground">
              {sourcesActive} / {sourcesTotal} sumber
            </span>
            <FolderOpenIcon aria-hidden="true" className="size-4 shrink-0" />
          </div>
          <span className="font-label text-xs tabular-nums text-muted-foreground">
            {formatJumlah(rowsTotal)} baris tersinkron
          </span>
        </div>

        <div className="flex flex-col justify-between gap-2 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-xs text-muted-foreground">
              Tingkat Keberhasilan
            </span>
            <BadgeMetric tone={errors > 0 ? 'amber' : 'emerald'}>
              {errors > 0 ? 'Perlu dicek' : 'Normal'}
            </BadgeMetric>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="whitespace-nowrap font-title text-lg font-extrabold tabular-nums text-foreground">
              {successRate === null
                ? 'Belum ada data'
                : `${successRate.toLocaleString('id-ID', { maximumFractionDigits: 1 })}% berhasil`}
            </span>
            <ShieldCheckIcon
              aria-hidden="true"
              className="size-4 shrink-0 text-emerald-600"
            />
          </div>
          <span className="font-label text-xs tabular-nums text-muted-foreground">
            {errors} gagal dari {formatJumlah(requests)} panggilan
          </span>
        </div>
      </div>
    </section>
  );
}
