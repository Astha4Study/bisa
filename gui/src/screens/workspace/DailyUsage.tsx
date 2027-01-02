import { CheckIcon, MoreHorizontalIcon } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { OverviewData, OverviewRange } from '@/lib/api';
import {
  formatToken,
  labelTanggalSumbu,
  OVERVIEW_PERIODS,
} from '@/lib/overview-format';

const chartConfig = {
  tokensIn: { label: 'Token Masuk', color: '#2563EB' },
  tokensOut: { label: 'Token Keluar', color: '#10B981' },
} satisfies ChartConfig;

const labelHari = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const labelBulan = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

/** Kunci "YYYY-MM" untuk 6 bulan terakhir (WIB), urut dari yang terlama. */
function enamBulanTerakhir(sekarang = new Date()) {
  const [tahun, bulan] = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
  })
    .format(sekarang)
    .split('-')
    .map(Number);

  return Array.from({ length: 6 }, (_, i) => {
    // Date.UTC otomatis mundur ke tahun sebelumnya jika bulannya negatif.
    const tanggal = new Date(Date.UTC(tahun, bulan - 1 - (5 - i), 1));
    return {
      kunci: tanggal.toISOString().slice(0, 7),
      label: labelBulan[tanggal.getUTCMonth()],
    };
  });
}

export function DailyUsage({
  data,
  range,
  onRangeChange,
}: {
  data?: OverviewData | null;
  range?: OverviewRange;
  onRangeChange?: (range: OverviewRange) => void;
}) {
  const daily = data?.daily ?? [];
  const breakdown = data?.breakdown ?? [];
  const rentangAktif = range ?? data?.range ?? '7d';
  const bulanan = rentangAktif === 'month';
  const rentang = bulanan ? '6 bulan terakhir' : '7 hari terakhir';

  const chartData = bulanan
    ? enamBulanTerakhir().map(({ kunci, label }) => {
        const isi = daily.filter((item) => item.date.startsWith(kunci));
        return {
          day: label,
          tokensIn: isi.reduce((total, item) => total + item.tokens_in, 0),
          tokensOut: isi.reduce((total, item) => total + item.tokens_out, 0),
        };
      })
    : daily.length > 0
      ? daily.map((item) => ({
          day: labelTanggalSumbu(item.date),
          tokensIn: item.tokens_in,
          tokensOut: item.tokens_out,
        }))
      : labelHari.map((day) => ({ day, tokensIn: 0, tokensOut: 0 }));
  const kosong = chartData.every(
    (item) => item.tokensIn === 0 && item.tokensOut === 0,
  );
  const warnaMasuk = kosong ? 'bg-slate-300 dark:bg-slate-600' : 'bg-blue-600';
  const warnaKeluar = kosong
    ? 'bg-slate-300 dark:bg-slate-600'
    : 'bg-emerald-500';

  return (
    <section className="flex h-full flex-col justify-between gap-5 rounded-lg border bg-card p-5 shadow-sm lg:col-span-7 lg:p-6">
      <div className="flex flex-col gap-2">
        {/* Baris judul: titik tiga sejajar dengan judul */}
        <div className="flex items-center justify-between gap-3">
          <h2 className="min-w-0 font-title text-base font-semibold tracking-tight text-foreground">
            Grafik Penggunaan {bulanan ? 'Bulanan' : 'Harian'} (Token AI)
          </h2>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  className="inline-flex size-8 shrink-0 items-center justify-center rounded-sm border bg-background text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                  type="button"
                />
              }
            >
              <MoreHorizontalIcon aria-hidden="true" className="size-4" />
              <span className="sr-only">Pilih rentang waktu penggunaan</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40 font-sans">
              <DropdownMenuGroup>
                <DropdownMenuLabel className="pointer-events-none">
                  Rentang waktu
                </DropdownMenuLabel>
                {OVERVIEW_PERIODS.map((item) => (
                  <DropdownMenuItem
                    key={item.id}
                    onClick={() => onRangeChange?.(item.id)}
                  >
                    <span className="flex-1">{item.label}</span>
                    {rentangAktif === item.id ? (
                      <CheckIcon
                        aria-hidden="true"
                        className="size-4 text-emerald-600"
                      />
                    ) : null}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <span className="font-sans text-sm text-muted-foreground">
            Perbandingan token masuk vs token keluar per{' '}
            {bulanan ? 'bulan' : 'hari'} ({rentang}, WIB)
          </span>
          <div className="flex items-center gap-4">
            <div className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className={`size-2.5 rounded-sm ${warnaMasuk}`}
              />
              <span className="font-label text-xs text-muted-foreground">
                Token Masuk
              </span>
            </div>
            <div className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className={`size-2.5 rounded-sm ${warnaKeluar}`}
              />
              <span className="font-label text-xs text-muted-foreground">
                Token Keluar
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="relative">
        <ChartContainer
          className="h-56 w-full font-label text-xs"
          config={chartConfig}
        >
          <BarChart accessibilityLayer data={chartData}>
            <CartesianGrid vertical={false} />
            <XAxis
              axisLine={false}
              dataKey="day"
              interval={0}
              tickLine={false}
              tickMargin={10}
            />
            {kosong ? <YAxis hide domain={[0, 1]} /> : null}
            {kosong ? null : (
              <ChartTooltip
                content={<ChartTooltipContent indicator="dashed" />}
                cursor={false}
              />
            )}
            {kosong ? (
              <ReferenceLine y={0} stroke="#CBD5E1" strokeWidth={2} />
            ) : null}
            <Bar
              dataKey="tokensIn"
              fill={kosong ? '#CBD5E1' : 'var(--color-tokensIn)'}
              opacity={kosong ? 0.5 : 1}
              radius={3}
            />
            <Bar
              dataKey="tokensOut"
              fill={kosong ? '#CBD5E1' : 'var(--color-tokensOut)'}
              opacity={kosong ? 0.5 : 1}
              radius={3}
            />
          </BarChart>
        </ChartContainer>
        {kosong ? (
          <span className="sr-only">
            Belum ada pemakaian token pada rentang ini.
          </span>
        ) : null}
      </div>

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
