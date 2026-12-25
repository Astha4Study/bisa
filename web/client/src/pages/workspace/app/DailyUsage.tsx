import { Bar, BarChart, CartesianGrid, XAxis } from 'recharts';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';

const chartData = [
  { day: 'Sen', reasoning: 138, local: 88 },
  { day: 'Sel', reasoning: 164, local: 104 },
  { day: 'Rab', reasoning: 192, local: 122 },
  { day: 'Kam', reasoning: 155, local: 98 },
  { day: 'Jum', reasoning: 216, local: 146 },
  { day: 'Sab', reasoning: 228, local: 156 },
  { day: 'Min', reasoning: 199, local: 128 },
];

const chartConfig = {
  reasoning: { label: 'AI Reasoning', color: '#2563EB' },
  local: { label: 'Local Tool', color: '#10B981' },
} satisfies ChartConfig;

const tokenBreakdown = [
  { label: 'POS & Audit', value: '128K tok' },
  { label: 'Sales & WA', value: '94K tok' },
  { label: 'Inventory', value: '62K tok' },
  { label: 'Planner', value: '36K tok' },
];

export default function DailyUsage() {
  return (
    <section className="flex h-full flex-col justify-between gap-5 rounded-lg border bg-card p-5 shadow-sm lg:col-span-7 lg:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-title text-base font-semibold tracking-tight text-foreground">
            Grafik Penggunaan Harian (Token &amp; Tool Calling)
          </h2>
          <span className="font-sans text-sm text-muted-foreground">
            Perbandingan penalaran AI vs eksekusi alat lokal per hari (7 hari
            terakhir)
          </span>
        </div>
        <div className="flex items-center gap-4">
          <div className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-2.5 rounded-sm bg-blue-600"
            />
            <span className="font-label text-xs text-muted-foreground">
              AI Reasoning
            </span>
          </div>
          <div className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-2.5 rounded-sm bg-emerald-500"
            />
            <span className="font-label text-xs text-muted-foreground">
              Local Tool
            </span>
          </div>
        </div>
      </div>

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
          <Bar dataKey="reasoning" fill="var(--color-reasoning)" radius={3} />
          <Bar dataKey="local" fill="var(--color-local)" radius={3} />
        </BarChart>
      </ChartContainer>

      <div className="grid grid-cols-2 gap-3 border-t pt-4 sm:grid-cols-4">
        {tokenBreakdown.map((item) => (
          <div
            className="flex flex-col gap-1 rounded-sm border bg-muted/40 p-2.5"
            key={item.label}
          >
            <span className="font-label text-xs text-muted-foreground">
              {item.label}
            </span>
            <span className="font-title text-sm font-extrabold tabular-nums text-foreground">
              {item.value}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
