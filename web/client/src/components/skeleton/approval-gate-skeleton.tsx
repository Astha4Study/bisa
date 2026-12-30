import { Skeleton } from '@/components/ui/skeleton';

function GateHeaderSkeleton() {
  return (
    <div className="flex flex-col justify-between gap-4 border-b bg-muted/40 px-5 py-5 lg:flex-row lg:items-center lg:px-6">
      <div className="flex items-center gap-4">
        <Skeleton className="h-14 w-24 shrink-0 rounded-md" />
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Skeleton className="h-5 w-56 rounded-sm" />
            <Skeleton className="h-5 w-24 rounded-full" />
          </div>
          <Skeleton className="h-3.5 w-96 max-w-xl rounded-sm" />
          <Skeleton className="h-3.5 w-72 max-w-xl rounded-sm" />
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-3 lg:flex-nowrap">
        <Skeleton className="h-7 w-28 rounded-full" />
      </div>
    </div>
  );
}

function GateStepsSkeleton() {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b bg-card px-5 py-2.5 sm:gap-3 lg:px-6">
      <Skeleton className="h-6 w-48 rounded-full" />
      <Skeleton className="size-3.5 rounded-sm" />
      <Skeleton className="h-6 w-44 rounded-full" />
      <div className="ml-auto">
        <Skeleton className="h-9 w-36 rounded" />
      </div>
    </div>
  );
}

function GateTicketCardSkeleton() {
  return (
    <div className="flex flex-col justify-between overflow-hidden rounded-md border bg-card">
      <div>
        <div className="flex items-center justify-between gap-2 border-b bg-amber-100 px-4 py-2 dark:bg-amber-900">
          <div className="flex items-center gap-1.5">
            <Skeleton className="size-3.5 rounded-sm" />
            <Skeleton className="h-3 w-32 rounded-sm" />
          </div>
          <Skeleton className="h-3 w-24 rounded-sm" />
        </div>

        <div className="flex flex-col gap-3 p-4">
          <div className="flex flex-col gap-1">
            <Skeleton className="h-3 w-48 rounded-sm" />
            <Skeleton className="h-4 w-full rounded-sm" />
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-sm border bg-muted/40 p-3">
            {['primer', 'sekunder'].map((key) => (
              <div className="flex flex-col gap-0.5" key={key}>
                <Skeleton className="h-3 w-24 rounded-sm" />
                <Skeleton className="h-3.5 w-28 rounded-sm" />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t bg-muted/20 px-4 py-3">
        <div className="flex items-center gap-1.5">
          <Skeleton className="size-3.5 rounded-sm" />
          <Skeleton className="h-3 w-32 rounded-sm" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Skeleton className="h-9 w-20 rounded" />
          <Skeleton className="h-9 w-24 rounded" />
        </div>
      </div>
    </div>
  );
}

function GateQueueSkeleton() {
  return (
    <section className="overflow-hidden rounded-lg border bg-card shadow-sm">
      <GateHeaderSkeleton />
      <GateStepsSkeleton />
      <div className="grid grid-cols-1 gap-4 p-5 lg:grid-cols-2 lg:p-6">
        <GateTicketCardSkeleton />
        <GateTicketCardSkeleton />
      </div>
    </section>
  );
}

function GateRulesSkeleton() {
  return (
    <section className="overflow-hidden rounded-lg border bg-card shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/40 px-5 py-4 lg:px-6">
        <div className="flex flex-wrap items-center gap-2.5">
          <Skeleton className="h-5 w-64 rounded-sm" />
          <Skeleton className="h-5 w-28 rounded-full" />
        </div>
        <Skeleton className="h-3 w-56 rounded-sm" />
      </div>

      <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-3 lg:p-6">
        {['diskon', 'pemasok', 'whatsapp'].map((key) => (
          <div
            className="flex flex-col justify-between gap-3 rounded-md border bg-muted/30 p-4"
            key={key}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Skeleton className="size-3.5 rounded-sm" />
                <Skeleton className="h-3 w-28 rounded-sm" />
              </div>
              <Skeleton className="h-5 w-20 rounded-full" />
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex flex-col gap-1 rounded-sm border bg-card p-3">
                <Skeleton className="h-3 w-32 rounded-sm" />
                <Skeleton className="h-3.5 w-24 rounded-sm" />
              </div>
              <div className="flex items-center gap-2 rounded-sm border bg-card px-3 py-2.5">
                <Skeleton className="size-3.5 shrink-0 rounded-sm" />
                <Skeleton className="h-3.5 w-full max-w-40 rounded-sm" />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 border-t pt-2.5">
              <Skeleton className="h-3 w-24 rounded-sm" />
              <Skeleton className="h-3 w-32 rounded-sm" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/** Skeleton halaman Approval Gate (/workspace/approval-gate). */
export function ApprovalGateSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <GateQueueSkeleton />
      <GateRulesSkeleton />
    </div>
  );
}
