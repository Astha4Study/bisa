import { Skeleton } from '@/components/ui/skeleton';

/** Skeleton halaman Tugas Saya (/workspace/tasks). */
export function TasksSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-lg border bg-card p-5 shadow-sm">
        <Skeleton className="h-6 w-36 rounded-sm" />
        <Skeleton className="mt-2 h-3.5 w-64 max-w-full rounded-sm" />
      </div>
    </div>
  );
}
