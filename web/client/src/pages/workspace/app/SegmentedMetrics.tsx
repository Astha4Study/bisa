import { FolderOpenIcon, ShieldCheckIcon, WalletIcon } from 'lucide-react';
import { type ReactNode, useId } from 'react';
import { Area, AreaChart, XAxis, YAxis } from 'recharts';
import { Link } from '@/components/link';
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import type { OverviewDaily, OverviewData } from '@/lib/auth';
import {
  formatJumlah,
  formatRupiah,
  formatToken,
  labelTanggalSumbu,
  persenPerubahan,
  tingkatKeberhasilan,
} from './overview-data';

const chartConfig = {
  requests: { label: 'Panggilan AI', color: '#2563EB' },
} satisfies ChartConfig;

function ExecutionSparkline({
  daily,
  bulanan,
}: {
  daily: OverviewDaily[];
  bulanan: boolean;
}) {
  const gradientId = `panggilan-${useId().replace(/:/g, '')}`;
  // Tanpa data: garis dasar putus-putus sebagai penanda tempat grafik.
  if (daily.every((item) => item.requests === 0))
    return (
      <div
        aria-hidden="true"
        className="flex h-10 w-28 shrink-0 items-end pb-1"
      >
        <div className="w-full border-b-2 border-dashed border-border" />
      </div>
    );
  const executions = daily.map((item) => ({
    day: labelTanggalSumbu(item.date, bulanan),
    requests: item.requests,
  }));

  return (
    <ChartContainer
      config={chartConfig}
      className="aspect-auto h-10 w-28 shrink-0"
    >
      <AreaChart
        accessibilityLayer
        data={executions}
        margin={{ top: 4, right: 4, bottom: 2, left: 4 }}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="0%"
              stopColor="var(--color-requests)"
              stopOpacity={0.3}
            />
            <stop
              offset="100%"
              stopColor="var(--color-requests)"
              stopOpacity={0}
            />
          </linearGradient>
        </defs>
        <XAxis dataKey="day" hide />
        <YAxis hide domain={[0, 'dataMax + 1']} />
        <ChartTooltip
          cursor={false}
          allowEscapeViewBox={{ x: true, y: true }}
          wrapperStyle={{ zIndex: 10 }}
          content={<ChartTooltipContent indicator="line" />}
        />
        <Area
          dataKey="requests"
          type="monotone"
          stroke="var(--color-requests)"
          strokeWidth={2}
          fill={`url(#${gradientId})`}
          dot={false}
          activeDot={{ r: 3 }}
        />
      </AreaChart>
    </ChartContainer>
  );
}

const warnaBadge = {
  muted: 'bg-muted text-muted-foreground',
  emerald:
    'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
  amber: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-200',
};

function Metric({
  label,
  badge,
  tone = 'muted',
  value,
  empty,
  visual,
  children,
}: {
  label: string;
  badge?: string;
  tone?: keyof typeof warnaBadge;
  value: string;
  empty: boolean;
  visual: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2 p-4">
      <div className="flex min-h-5 items-center justify-between gap-2">
        <span className="font-label text-xs text-muted-foreground">
          {label}
        </span>
        {badge ? (
          <span
            className={`whitespace-nowrap rounded-full px-2 py-0.5 font-label text-xs tabular-nums ${warnaBadge[tone]}`}
          >
            {badge}
          </span>
        ) : null}
      </div>
      <div className="flex min-h-10 items-center justify-between gap-2">
        <span
          className={`whitespace-nowrap font-title text-lg font-extrabold tabular-nums ${empty ? 'text-muted-foreground' : 'text-foreground'}`}
        >
          {value}
        </span>
        {visual}
      </div>
      <div className="flex flex-col gap-1 font-label text-xs tabular-nums text-muted-foreground">
        {children}
      </div>
    </div>
  );
}

function IkonMetrik({ children }: { children: ReactNode }) {
  return (
    <span
      aria-hidden="true"
      className="grid size-9 shrink-0 place-items-center rounded-lg border bg-muted/40 [&>svg]:size-4"
    >
      {children}
    </span>
  );
}

export default function SegmentedMetrics({
  data,
}: {
  data: OverviewData | null;
}) {
  const summary = data?.summary;
  const desktop = data?.desktop;
  const requests = summary?.requests ?? 0;
  const errors = summary?.errors ?? 0;
  const unpriced = summary?.unpriced_requests ?? 0;
  const sourcesActive = desktop?.sources_active ?? 0;
  const sourcesTotal = desktop?.sources_total ?? 0;
  const successRate = tingkatKeberhasilan(summary);
  const adaPanggilan = requests > 0;
  const adaSumber = sourcesTotal > 0;
  const sebelumnya = summary?.previous.requests ?? 0;
  const naik = sebelumnya > 0 && requests >= sebelumnya;

  return (
    <section className="overflow-hidden rounded-lg border bg-card shadow-sm">
      <div className="grid grid-cols-1 divide-y sm:grid-cols-2 sm:divide-x sm:divide-y-0 xl:grid-cols-4">
        <Metric
          badge={
            adaPanggilan ? persenPerubahan(requests, sebelumnya) : undefined
          }
          empty={!adaPanggilan}
          label="Panggilan AI"
          tone={naik ? 'emerald' : 'muted'}
          value={`${formatJumlah(requests)} panggilan`}
          visual={
            <ExecutionSparkline
              bulanan={data?.range === 'month'}
              daily={data?.daily ?? []}
            />
          }
        >
          <span>
            {adaPanggilan
              ? `Rata-rata ${(summary?.avg_requests_per_day ?? 0).toLocaleString('id-ID', { maximumFractionDigits: 1 })} panggilan/hari`
              : 'Grafik muncul setelah panggilan pertama.'}
          </span>
        </Metric>

        <Metric
          badge="Estimasi"
          empty={!adaPanggilan}
          label="Estimasi Biaya AI"
          value={formatRupiah(summary?.cost_idr ?? 0)}
          visual={
            <IkonMetrik>
              <WalletIcon />
            </IkonMetrik>
          }
        >
          <span>
            {adaPanggilan
              ? `${formatToken(summary?.tokens_total ?? 0)} • ${formatRupiah(summary?.avg_cost_per_day ?? 0)}/hari`
              : 'Belum ada biaya pada rentang ini.'}
          </span>
          {unpriced > 0 ? (
            <span className="text-[11px] text-amber-700 dark:text-amber-300">
              Biaya belum mencakup {formatJumlah(unpriced)} panggilan tanpa
              harga model.
            </span>
          ) : null}
        </Metric>

        <Metric
          badge="Read-Only"
          empty={!adaSumber}
          label="Data Lokal"
          tone="emerald"
          value={`${adaSumber ? `${sourcesActive} / ${sourcesTotal}` : '0'} sumber`}
          visual={
            <IkonMetrik>
              <FolderOpenIcon />
            </IkonMetrik>
          }
        >
          {adaSumber ? (
            <span>
              {formatJumlah(desktop?.rows_total ?? 0)} baris tersinkron
            </span>
          ) : (
            <Link
              className="self-start text-blue-700 hover:underline dark:text-blue-300"
              to="/workspace/desktop-sync"
            >
              Hubungkan folder atau database
            </Link>
          )}
        </Metric>

        <Metric
          badge={
            successRate === null
              ? undefined
              : errors > 0
                ? 'Perlu dicek'
                : 'Normal'
          }
          empty={successRate === null}
          label="Tingkat Keberhasilan"
          tone={errors > 0 ? 'amber' : 'emerald'}
          value={
            successRate === null
              ? 'Belum dinilai'
              : `${successRate.toLocaleString('id-ID', { maximumFractionDigits: 1 })}% berhasil`
          }
          visual={
            <IkonMetrik>
              <ShieldCheckIcon
                className={
                  successRate === null ? undefined : 'text-emerald-600'
                }
              />
            </IkonMetrik>
          }
        >
          <span>
            {successRate === null
              ? 'Dihitung dari panggilan AI yang masuk.'
              : `${errors} gagal dari ${formatJumlah(requests)} panggilan`}
          </span>
        </Metric>
      </div>
    </section>
  );
}
