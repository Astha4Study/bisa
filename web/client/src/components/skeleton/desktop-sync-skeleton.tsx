import { Skeleton } from '@/components/ui/skeleton';
import { SyncLogTableSkeleton } from './table-skeletons';

function TelemetryStripSkeleton() {
  return (
    <section className="overflow-hidden rounded-lg border bg-card shadow-sm">
      <div className="grid grid-cols-1 divide-y sm:grid-cols-2 sm:divide-x sm:divide-y-0 xl:grid-cols-4">
        {['koneksi', 'baris', 'polling', 'proteksi'].map((key) => (
          <div className="flex flex-col gap-1 px-4 py-3.5" key={key}>
            <div className="flex items-center justify-between gap-2">
              <Skeleton className="h-3 w-28 rounded-sm" />
              <Skeleton className="size-4 shrink-0 rounded-sm" />
            </div>
            <Skeleton className="h-4 w-28 rounded-sm" />
            <Skeleton className="h-3 w-32 rounded-sm" />
          </div>
        ))}
      </div>
    </section>
  );
}

function DesktopBridgeSkeleton() {
  return (
    <section className="overflow-hidden rounded-lg border bg-card shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/40 px-5 py-3 lg:px-6">
        <div className="flex flex-wrap items-center gap-2.5">
          <Skeleton className="h-5 w-48 rounded-full" />
          <Skeleton className="h-3 w-56 rounded-sm" />
        </div>
        <div className="flex items-center gap-3">
          <Skeleton className="h-3 w-28 rounded-sm" />
          <Skeleton className="h-3 w-36 rounded-sm" />
        </div>
      </div>

      <div className="flex flex-col justify-between gap-6 p-5 lg:p-6 xl:flex-row xl:items-center">
        <div className="flex min-w-0 flex-1 flex-col items-stretch md:flex-row md:items-center">
          <div className="flex min-w-45 flex-1 items-center gap-3 rounded-md border bg-muted/40 p-3">
            <Skeleton className="size-11 shrink-0 rounded-sm" />
            <div className="flex min-w-0 flex-col gap-1">
              <Skeleton className="h-3 w-24 rounded-sm" />
              <Skeleton className="h-3.5 w-32 rounded-sm" />
            </div>
          </div>

          <div
            aria-hidden="true"
            className="flex h-32 shrink-0 flex-col items-center md:h-8 md:w-56 md:flex-row md:px-1"
          >
            <span className="relative flex-1 self-stretch">
              <span className="absolute inset-y-0 left-1/2 -ml-px w-0.5 bg-foreground/20 md:inset-x-0 md:inset-y-auto md:top-1/2 md:-mt-px md:ml-0 md:h-0.5 md:w-auto" />
            </span>
            <Skeleton className="h-6 w-20 shrink-0 rounded-full" />
            <span className="relative flex-1 self-stretch">
              <span className="absolute inset-y-0 left-1/2 -ml-px w-0.5 bg-foreground/20 md:inset-x-0 md:inset-y-auto md:top-1/2 md:-mt-px md:ml-0 md:h-0.5 md:w-auto" />
            </span>
          </div>

          <div className="flex min-w-45 flex-1 items-center gap-3 rounded-md border bg-muted/40 p-3">
            <Skeleton className="size-11 shrink-0 rounded-sm" />
            <div className="flex min-w-0 flex-col gap-1">
              <Skeleton className="h-3 w-28 rounded-sm" />
              <Skeleton className="h-3.5 w-32 rounded-sm" />
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2.5 sm:flex-nowrap">
          <Skeleton className="h-9 w-48 rounded" />
          <Skeleton className="h-9 w-32 rounded" />
        </div>
      </div>
    </section>
  );
}

function FolderMappingSkeleton() {
  return (
    <section className="overflow-hidden rounded-lg border bg-card shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/40 px-5 py-4 lg:px-6">
        <div className="flex flex-col gap-1">
          <Skeleton className="h-5 w-64 rounded-sm" />
          <Skeleton className="h-3.5 w-80 max-w-full rounded-sm" />
        </div>
        <Skeleton className="h-9 w-44 rounded" />
      </div>

      <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-3 lg:p-6">
        {['pos', 'rekap', 'faktur'].map((key) => (
          <div className="flex flex-col" key={key}>
            <Skeleton className="relative z-10 -mb-px h-6 w-40 self-start rounded-t-md rounded-b-none" />
            <div className="flex flex-1 flex-col justify-between gap-3.5 rounded-b-md rounded-tr-md border bg-muted/40 p-4">
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <Skeleton className="size-10 shrink-0 rounded-sm" />
                  <div className="min-w-0 flex-col gap-1">
                    <Skeleton className="h-3.5 w-32 max-w-full rounded-sm" />
                    <Skeleton className="mt-1 h-3 w-24 max-w-full rounded-sm" />
                  </div>
                </div>
                <Skeleton className="mt-1 size-4 shrink-0 rounded-[4px]" />
              </div>

              <div className="flex items-center justify-between gap-2 rounded-sm border bg-card px-3 py-2">
                <Skeleton className="h-3 w-28 rounded-sm" />
                <Skeleton className="h-3 w-16 shrink-0 rounded-sm" />
              </div>

              <div className="flex items-center justify-between gap-2 border-t pt-1">
                <Skeleton className="h-3 w-16 rounded-sm" />
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function RecentSyncSkeleton() {
  return (
    <section className="overflow-hidden rounded-lg border bg-card shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/40 px-5 py-4 lg:px-6">
        <div className="flex flex-wrap items-center gap-2.5">
          <Skeleton className="h-5 w-56 rounded-sm" />
          <Skeleton className="h-5 w-40 rounded-full" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-3 w-10 rounded-sm" />
          <Skeleton className="h-8 w-40 rounded-sm" />
        </div>
      </div>

      <SyncLogTableSkeleton rows={4} />
    </section>
  );
}

/** Skeleton halaman Desktop Sync (/workspace/desktop-sync). */
export function DesktopSyncSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <TelemetryStripSkeleton />
      <DesktopBridgeSkeleton />
      <FolderMappingSkeleton />
      <RecentSyncSkeleton />
    </div>
  );
}
