import { Skeleton } from "@/components/ui/skeleton";
import { RecentActivityTableSkeleton } from "./table-skeletons";

const chartBars = [
  { day: "sen", ai: 45, local: 29 },
  { day: "sel", ai: 54, local: 34 },
  { day: "rab", ai: 63, local: 40 },
  { day: "kam", ai: 51, local: 32 },
  { day: "jum", ai: 71, local: 48 },
  { day: "sab", ai: 75, local: 51 },
  { day: "min", ai: 65, local: 42 },
];

const metricCells = [
  { key: "panggilan", sparkline: true },
  { key: "biaya", sparkline: false },
  { key: "data-lokal", sparkline: false },
  { key: "keberhasilan", sparkline: false },
];

function WorkspaceHeroSkeleton() {
  return (
    <section className="relative overflow-hidden rounded-lg border bg-card shadow-sm">
      <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
        <div className="relative z-10 flex flex-col justify-center gap-4 p-6 lg:col-span-7 lg:p-7">
          <div className="flex flex-wrap items-center gap-2.5">
            <Skeleton className="h-6 w-28 rounded-full" />
            <Skeleton className="h-6 w-20 rounded-full" />
            <Skeleton className="h-6 w-32 rounded-full" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-7 w-3/4 rounded-sm" />
            <Skeleton className="h-3.5 w-full max-w-xl rounded-sm" />
            <Skeleton className="h-3.5 w-4/5 max-w-xl rounded-sm" />
          </div>
          <div className="flex items-center rounded-sm border bg-muted/40 px-3 py-2">
            <div className="flex h-4 flex-wrap items-center gap-x-3 gap-y-1.5">
              <Skeleton className="h-3 w-24 rounded-sm" />
              <Skeleton className="h-3 w-14 rounded-sm" />
              <Skeleton className="h-3 w-16 rounded-sm" />
              <Skeleton className="h-3 w-16 rounded-sm" />
              <Skeleton className="h-3 w-24 rounded-sm" />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Skeleton className="h-9 w-44 rounded" />
          </div>
        </div>
        <div className="relative min-h-65 overflow-hidden border-t bg-muted/40 lg:col-span-5 lg:border-t-0 lg:border-l">
          <Skeleton className="absolute inset-0 rounded-none" />
          <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-center gap-2">
            <Skeleton className="h-7 w-44 rounded-sm" />
            <Skeleton className="h-7 w-36 rounded-sm" />
          </div>
        </div>
      </div>
    </section>
  );
}

function SegmentedMetricsSkeleton() {
  return (
    <section className="overflow-hidden rounded-lg border bg-card shadow-sm">
      <div className="grid grid-cols-1 divide-y sm:grid-cols-2 sm:divide-x sm:divide-y-0 xl:grid-cols-4">
        {metricCells.map((cell) => (
          <div className="flex flex-col justify-between gap-2 p-4" key={cell.key}>
            <div className="flex items-center justify-between gap-2">
              <Skeleton className="h-3 w-24 rounded-sm" />
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
            <div className="flex items-end justify-between gap-2">
              <Skeleton className="h-5 w-28 rounded-sm" />
              {cell.sparkline ? <Skeleton className="h-10 w-28 shrink-0 rounded-sm" /> : <Skeleton className="size-4 shrink-0 rounded-sm" />}
            </div>
            <Skeleton className="h-3 w-36 rounded-sm" />
          </div>
        ))}
      </div>
    </section>
  );
}

function DailyUsageSkeleton() {
  return (
    <section className="flex h-full flex-col justify-between gap-5 rounded-lg border bg-card p-5 shadow-sm lg:col-span-7 lg:p-6">
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <Skeleton className="h-5 w-72 max-w-full rounded-sm" />
          <Skeleton className="size-8 shrink-0 rounded-sm border" />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <Skeleton className="h-3.5 w-80 max-w-full rounded-sm" />
          <div className="flex items-center gap-4">
            <div className="inline-flex items-center gap-1.5">
              <Skeleton className="size-2.5 rounded-sm" />
              <Skeleton className="h-3 w-20 rounded-sm" />
            </div>
            <div className="inline-flex items-center gap-1.5">
              <Skeleton className="size-2.5 rounded-sm" />
              <Skeleton className="h-3 w-16 rounded-sm" />
            </div>
          </div>
        </div>
      </div>

      <div className="flex h-56 w-full items-end gap-3 font-label text-xs">
        {chartBars.map((bar) => (
          <div className="flex h-full flex-1 flex-col justify-end gap-2" key={bar.day}>
            <div className="flex flex-1 items-end justify-center gap-1">
              <Skeleton className="w-1/3 rounded-t-sm" style={{ height: `${bar.ai}%` }} />
              <Skeleton className="w-1/3 rounded-t-sm" style={{ height: `${bar.local}%` }} />
            </div>
            <Skeleton className="mx-auto h-3 w-6 rounded-sm" />
          </div>
        ))}
      </div>

      <div className="border-t pt-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {["pos", "sales", "inventory", "planner"].map((key) => (
            <div className="flex flex-col gap-1 rounded-sm border bg-muted/40 p-2.5" key={key}>
              <Skeleton className="h-3 w-16 rounded-sm" />
              <Skeleton className="h-4 w-20 rounded-sm" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function DesktopStatusSkeleton() {
  return (
    <section className="flex h-full flex-col gap-4 rounded-lg border bg-card p-5 shadow-sm lg:col-span-5 lg:p-6">
      <div className="flex items-center justify-between gap-2">
        <Skeleton className="h-5 w-44 rounded-sm" />
        <Skeleton className="h-5 w-20 rounded-full" />
      </div>

      <div className="grid grid-cols-2 divide-x rounded-lg border sm:grid-cols-[1fr_1fr_1.4fr]">
        {["sumber", "baris", "sinkron"].map((key, i) => (
          <div className={`flex min-w-0 flex-col gap-1 px-3 py-2.5 ${i === 2 ? "col-span-2 border-t sm:col-span-1 sm:border-t-0" : ""}`} key={key}>
            <Skeleton className="h-3 w-20 rounded-sm" />
            <Skeleton className={`${i === 2 ? "h-4 w-28" : "h-5 w-16"} rounded-sm`} />
          </div>
        ))}
      </div>

      <div className="flex w-full flex-col">
        <div className="relative z-10 -mb-px flex items-end gap-1 overflow-x-auto scrollbar-none">
          <span className="flex h-8 max-w-full shrink-0 items-center gap-1.5 rounded-t-lg border border-b-0 bg-muted px-3">
            <Skeleton className="h-3 w-20 rounded-sm" />
            <Skeleton className="h-3 w-4 rounded-sm" />
          </span>
          <span className="flex h-8 max-w-full shrink-0 items-center gap-1.5 rounded-t-lg border border-b-0 px-3">
            <Skeleton className="h-3 w-16 rounded-sm" />
          </span>
        </div>
        <div className="rounded-lg rounded-tl-none border bg-muted p-1">
          <div className="rounded-md border bg-card">
            <ul className="max-h-40 divide-y overflow-y-auto">
              {["berkas-a", "berkas-b", "berkas-c"].map((key) => (
                <li className="flex min-w-0 items-center gap-2.5 px-3 py-2" key={key}>
                  <Skeleton className="size-4 shrink-0 rounded-sm" />
                  <Skeleton className="h-3 w-40 max-w-full rounded-sm" />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <span className="inline-flex items-center gap-2">
          <Skeleton className="size-4 shrink-0 rounded-sm" />
          <Skeleton className="h-3 w-44 rounded-sm" />
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Skeleton className="size-3.5 shrink-0 rounded-sm" />
          <Skeleton className="h-3 w-36 rounded-sm" />
        </span>
      </div>
    </section>
  );
}

function RecentActivityWorkspaceSkeleton() {
  return (
    <section className="overflow-hidden rounded-lg border bg-card shadow-sm">
      <div className="flex flex-col gap-3 border-b px-5 py-4 lg:px-6">
        <div className="flex items-center justify-between gap-3">
          <Skeleton className="h-5 w-56 max-w-full rounded-sm" />
          <Skeleton className="h-3 w-28 shrink-0 rounded-sm" />
        </div>
        <Skeleton className="h-3.5 `w-120 max-w-full rounded-sm" />
      </div>
      <RecentActivityTableSkeleton rows={10} />
    </section>
  );
}

/** Skeleton halaman Overview & Usage (/workspace). */
export function WorkspaceOverviewSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <WorkspaceHeroSkeleton />
      <SegmentedMetricsSkeleton />
      <main className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-12">
        <DailyUsageSkeleton />
        <DesktopStatusSkeleton />
      </main>
      <RecentActivityWorkspaceSkeleton />
    </div>
  );
}
