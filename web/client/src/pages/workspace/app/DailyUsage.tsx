import { Bar, BarChart, CartesianGrid, XAxis } from 'recharts';
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import type { OverviewData } from '@/lib/auth';
import { formatToken, labelTanggalSumbu } from './overview-data';

const chartConfig = {
  tokensIn: { label: 'Token Masuk', color: '#2563EB' },
  tokensOut: { label: 'Token Keluar', color: '#10B981' },
} satisfies ChartConfig;

export default function DailyUsage({ data }: { data: OverviewData | null }) {
  const daily = data?.daily ?? [];
  const breakdown = data?.breakdown ?? [];
  const totalTokens = data?.summary.tokens_total ?? 0;
  const kosong = daily.length === 0 || totalTokens === 0;
  const rentang =
    data?.range === '30d' ? '30 hari terakhir' : '7 hari terakhir';
  const chartData = daily.map((item) => ({
    day: labelTanggalSumbu(item.date),
    tokensIn: item.tokens_in,
    tokensOut: item.tokens_out,
  }));

  return (
    <section className="flex h-full flex-col justify-between gap-5 rounded-lg border bg-card p-5 shadow-sm lg:col-span-7 lg:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-title text-base font-semibold tracking-tight text-foreground">
            Grafik Penggunaan Harian (Token AI)
          </h2>
          <span className="font-sans text-sm text-muted-foreground">
            Perbandingan token masuk vs token keluar per hari ({rentang}, WIB)
          </span>
        </div>
        <div className="flex items-center gap-4">
          <div className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-2.5 rounded-sm bg-blue-600"
            />
            <span className="font-label text-xs text-muted-foreground">
              Token Masuk
            </span>
          </div>
          <div className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-2.5 rounded-sm bg-emerald-500"
            />
            <span className="font-label text-xs text-muted-foreground">
              Token Keluar
            </span>
          </div>
        </div>
      </div>

      {kosong ? (
        <div className="flex h-56 items-center justify-center rounded-sm border border-dashed bg-muted/20 px-4 text-center font-sans text-sm text-muted-foreground">
          Belum ada pemakaian token pada rentang ini.
        </div>
      ) : (
        <ChartContainer
          className="h-56 w-full font-label text-xs"
          config={chartConfig}
        >
          <BarChart accessibilityLayer data={chartData}>
            <CartesianGrid vertical={false} />
            <XAxis
              axisLine={false}
              dataKey="day"
              tickLine={false}
              tickMargin={10}
            />
            <ChartTooltip
              content={<ChartTooltipContent indicator="dashed" />}
              cursor={false}
            />
            <Bar dataKey="tokensIn" fill="var(--color-tokensIn)" radius={3} />
            <Bar dataKey="tokensOut" fill="var(--color-tokensOut)" radius={3} />
          </BarChart>
        </ChartContainer>
      )}

      <div className="border-t pt-4">
        {breakdown.length === 0 ? (
          <span className="font-sans text-sm text-muted-foreground">
            Belum ada rincian pemakaian per model.
          </span>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {breakdown.map((item) => (
              <div
                className="flex flex-col gap-1 rounded-sm border bg-muted/40 p-2.5"
                key={item.model}
              >
                <span className="truncate font-label text-xs text-muted-foreground">
                  {item.model}
                </span>
                <span className="font-title text-sm font-extrabold tabular-nums text-foreground">
                  {formatToken(item.tokens_total)}
                </span>
                <span className="font-label text-[11px] tabular-nums text-muted-foreground">
                  {item.requests.toLocaleString('id-ID')} panggilan
                </span>
                {(item.unpriced_requests ?? 0) > 0 ? (
                  <span className="font-label text-[11px] text-amber-700 dark:text-amber-300">
                    Harga belum diatur
                  </span>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
