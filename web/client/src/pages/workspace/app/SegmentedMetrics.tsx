import {
  ArrowRightIcon,
  FolderOpenIcon,
  ShieldCheckIcon,
  WalletIcon,
} from 'lucide-react';
import { Link } from '@/components/link';
import { cn } from '@/lib/utils';

const sparkline = '2,18 11,14 20,16 29,9 38,11 47,5 54,3';

export default function SegmentedMetrics() {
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
            <svg
              aria-hidden="true"
              className="shrink-0"
              fill="none"
              height="22"
              viewBox="0 0 56 22"
              width="56"
            >
              <polyline
                points={sparkline}
                stroke="#2563EB"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
              />
              <circle cx="54" cy="3" fill="#10B981" r="2.5" />
            </svg>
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

        <Link
          className={cn(
            'flex flex-col justify-between gap-2 p-4 transition-colors',
            'bg-amber-50/40 hover:bg-amber-50/70 dark:bg-amber-950/20 dark:hover:bg-amber-950/30',
          )}
          to="/workspace"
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
        </Link>
      </div>
    </section>
  );
}
