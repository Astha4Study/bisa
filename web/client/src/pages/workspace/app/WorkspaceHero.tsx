import { ClockIcon, ShieldCheckIcon } from 'lucide-react';
import WarungIllustration from '@/assets/illustration/warung-illustration.png';
import { ButtonPrimary } from '@/components/pixel-button';
import { getSession, type OverviewData } from '@/lib/auth';
import { cn } from '@/lib/utils';
import {
  formatJumlah,
  formatRupiah,
  formatToken,
  formatWaktuWIB,
  type PeriodId,
  periods,
} from './overview-data';

interface WorkspaceHeroProps {
  overview: OverviewData | null;
  range: PeriodId;
  onRangeChange: (range: PeriodId) => void;
  loading?: boolean;
  refreshing?: boolean;
}

export function WorkspaceHero({
  overview,
  range,
  onRangeChange,
  loading = false,
  refreshing = false,
}: WorkspaceHeroProps) {
  const session = getSession();
  const storeName = session?.store.name || 'Workspace Anda';
  const ringkasan = overview?.summary;
  const rangeLabel = range === '30d' ? '30 hari terakhir' : '7 hari terakhir';

  return (
    <section className="relative overflow-hidden rounded-lg border bg-card shadow-sm">
      <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
        <div className="relative z-10 flex flex-col justify-center gap-4 p-6 lg:col-span-7 lg:p-7">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
              <span
                aria-hidden="true"
                className="size-2 rounded-full bg-emerald-500"
              />
              <span className="font-label text-xs">Data lokal &amp; aman</span>
            </span>
            {overview ? (
              <span className="rounded-full bg-blue-50 px-2.5 py-1 font-label text-xs text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                Data nyata
              </span>
            ) : null}
            {session ? (
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 font-label text-xs text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                Terhubung ke backend
              </span>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <h2 className="text-balance font-title text-lg font-extrabold tracking-tight text-foreground lg:text-xl">
              Pemantauan Agen &amp; Biaya AI {storeName}
            </h2>
            <p className="max-w-xl text-pretty font-sans text-sm leading-relaxed text-muted-foreground">
              Pantau panggilan AI, estimasi biaya token, dan sinkronisasi data
              lokal workspace dalam satu ringkasan.
            </p>
            <div className="flex flex-wrap items-center gap-2 font-label text-xs text-muted-foreground">
              <ClockIcon aria-hidden="true" className="size-3.5" />
              {overview
                ? `Diperbarui ${formatWaktuWIB(overview.generated_at)}`
                : loading
                  ? 'Memuat data overview...'
                  : 'Belum ada data'}
              {refreshing ? <span>• Menyegarkan...</span> : null}
            </div>
          </div>

          {ringkasan ? (
            <dl
              aria-live="polite"
              className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-sm border bg-muted/40 px-3 py-2 font-label text-xs tabular-nums"
            >
              <dt className="text-muted-foreground">{rangeLabel}</dt>
              <dd className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <span className="text-foreground">
                  {formatJumlah(ringkasan.requests)} panggilan
                </span>
                <span aria-hidden="true" className="text-muted-foreground">
                  •
                </span>
                <span className="text-foreground">
                  {formatToken(ringkasan.tokens_total)}
                </span>
                <span aria-hidden="true" className="text-muted-foreground">
                  •
                </span>
                <span className="text-foreground">
                  {formatRupiah(ringkasan.cost_idr)}
                </span>
                <span aria-hidden="true" className="text-muted-foreground">
                  •
                </span>
                <span className="text-muted-foreground">
                  ~
                  {ringkasan.avg_requests_per_day.toLocaleString('id-ID', {
                    maximumFractionDigits: 1,
                  })}{' '}
                  panggilan/hari
                </span>
              </dd>
            </dl>
          ) : null}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <fieldset className="m-0 inline-flex min-w-0 items-center gap-1 rounded-sm border bg-muted/50 p-1">
              <legend className="sr-only">Rentang waktu ringkasan</legend>
              {periods.map((item) => (
                <button
                  aria-pressed={range === item.id}
                  className={cn(
                    'rounded-sm border px-3 py-1.5 font-label text-xs transition-colors',
                    range === item.id
                      ? 'border-border bg-background text-foreground shadow-sm'
                      : 'border-transparent text-muted-foreground hover:text-foreground',
                  )}
                  key={item.id}
                  onClick={() => onRangeChange(item.id)}
                  type="button"
                >
                  {item.label}
                </button>
              ))}
            </fieldset>

            <ButtonPrimary className="gap-2" to="/workspace/approval-gate">
              <ShieldCheckIcon aria-hidden="true" className="size-4" />
              <span className="whitespace-nowrap">Buka Approval Gate</span>
            </ButtonPrimary>
          </div>
        </div>

        <div className="relative min-h-65 overflow-hidden border-t bg-muted/40 lg:col-span-5 lg:border-t-0 lg:border-l">
          <img
            alt="Ilustrasi pixel art warung BISA: robot agen AI di samping mesin kasir dan rak produk"
            className="absolute inset-0 size-full object-cover object-center [image-rendering:pixelated]"
            height={880}
            src={WarungIllustration}
            width={1176}
          />
          {overview ? (
            <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-sm border bg-card/95 px-2.5 py-1 shadow-sm">
                <span
                  aria-hidden="true"
                  className="size-2 rounded-full bg-blue-600"
                />
                <span className="font-label text-xs tabular-nums text-foreground">
                  {formatToken(overview.summary.tokens_total)} terpakai
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-sm border bg-card/95 px-2.5 py-1 shadow-sm">
                <span
                  aria-hidden="true"
                  className="size-2 rounded-full bg-emerald-500"
                />
                <span className="font-label text-xs tabular-nums text-foreground">
                  {formatJumlah(overview.summary.requests)} panggilan AI
                </span>
              </span>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
