import { Skeleton } from '@/components/ui/skeleton';
import { ActivityTableSkeleton } from './table-skeletons';

function AuditSummaryStripSkeleton() {
  return (
    <section className="overflow-hidden rounded-lg border bg-card shadow-sm">
      <div className="grid grid-cols-1 divide-y sm:grid-cols-2 sm:divide-x sm:divide-y-0 xl:grid-cols-4">
        {['total-log', 'biaya', 'disetujui'].map((key) => (
          <div className="flex flex-col gap-1 p-4" key={key}>
            <Skeleton className="h-3 w-32 rounded-sm" />
            <Skeleton className="h-5 w-28 rounded-sm" />
            <Skeleton className="h-3 w-36 rounded-sm" />
          </div>
        ))}

        <div className="flex items-center gap-3 p-4">
          <Skeleton className="size-14 shrink-0 rounded-sm" />
          <div className="flex flex-col gap-1">
            <Skeleton className="h-3 w-24 rounded-sm" />
            <Skeleton className="h-3 w-28 rounded-sm" />
          </div>
        </div>
      </div>
    </section>
  );
}

function AuditTrailSkeleton() {
  return (
    <section className="overflow-hidden rounded-lg border bg-card shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/40 px-5 py-4 lg:px-6">
        <div className="relative min-w-60 max-w-sm flex-1">
          <Skeleton className="h-8 w-full rounded-sm" />
        </div>
        <Skeleton className="h-8 w-44 rounded-sm" />
      </div>

      <ActivityTableSkeleton rows={6} />
    </section>
  );
}

/** Skeleton halaman Audit Log (/workspace/audit-log). */
export function AuditLogSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <AuditSummaryStripSkeleton />
      <AuditTrailSkeleton />
    </div>
  );
}
