import { Skeleton } from '@/components/ui/skeleton';

/** Satu baris perangkat skeleton untuk tab Perangkat & Lainnya di /workspace/settings. */
export function SignedDeviceRowSkeleton() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
      <div className="flex min-w-0 items-start gap-3">
        <Skeleton className="size-10 shrink-0 rounded-sm" />
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <Skeleton className="h-4 w-40 rounded-sm" />
            <Skeleton className="h-4 w-20 rounded-full" />
          </div>
          <Skeleton className="h-3 w-64 max-w-full rounded-sm" />
        </div>
      </div>
      <Skeleton className="h-7 w-20 rounded-sm" />
    </div>
  );
}
