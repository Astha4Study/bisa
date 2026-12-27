import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

const ringkasan = ['saldo', 'tagihan', 'pemakaian'];
const paket = [
  { key: 'pemula', active: false },
  { key: 'populer', active: true },
  { key: 'umkm-aktif', active: false },
  { key: 'multi-cabang', active: false },
];

function RingkasanSkeleton() {
  return (
    <div className="overflow-hidden rounded-lg border bg-card shadow-sm">
      <div className="grid grid-cols-1 divide-y md:grid-cols-3 md:divide-x md:divide-y-0">
        {ringkasan.map((key) => (
          <div className="flex flex-col justify-between gap-1 p-4" key={key}>
            <div className="flex items-center justify-between gap-2">
              <Skeleton className="h-3 w-28 rounded-sm" />
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
            <Skeleton className="h-7 w-40 rounded-sm" />
            <Skeleton className="h-3 w-48 rounded-sm" />
          </div>
        ))}
      </div>
    </div>
  );
}

function TabMenuSkeleton() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="inline-flex w-full flex-wrap items-center gap-1 rounded-md border bg-card p-1 shadow-sm sm:w-auto">
        <Skeleton className="h-8 w-full rounded-sm sm:w-28" />
        <Skeleton className="h-8 w-full rounded-sm sm:w-44" />
      </div>
    </div>
  );
}

function PaymentTabsSkeleton() {
  return (
    <section className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
      <div className="flex flex-col gap-5 lg:col-span-7">
        <section className="flex flex-col gap-4 rounded-lg border bg-card p-5 shadow-sm">
          <div className="flex flex-col gap-1">
            <Skeleton className="h-5 w-48 rounded-sm" />
            <Skeleton className="h-3.5 w-80 max-w-full rounded-sm" />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {paket.map((item) => (
              <div
                className={cn(
                  'flex flex-col gap-1.5 rounded-md border p-4',
                  item.active &&
                    'border-2 border-blue-600 bg-blue-50/40 dark:bg-blue-950/30',
                )}
                key={item.key}
              >
                <div className="flex items-center justify-between gap-2">
                  <Skeleton className="h-3 w-16 rounded-sm" />
                  <Skeleton className="h-5 w-20 rounded-full" />
                </div>
                <Skeleton className="h-6 w-32 rounded-sm" />
                <Skeleton className="h-3 w-40 rounded-sm" />
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-1.5 rounded-md border bg-muted/40 p-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-1">
              <Skeleton className="h-3 w-64 max-w-full rounded-sm" />
              <Skeleton className="h-3 w-56 max-w-full rounded-sm" />
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Skeleton className="h-3 w-5 rounded-sm" />
              <Skeleton className="h-9 w-36 rounded-sm" />
            </div>
          </div>
        </section>
      </div>

      <aside className="flex flex-col gap-5 rounded-lg border bg-card p-5 shadow-sm lg:sticky lg:top-24 lg:col-span-5">
        <div className="flex items-center justify-between gap-2 border-b pb-4">
          <Skeleton className="h-5 w-48 rounded-sm" />
          <Skeleton className="h-5 w-20 rounded-full" />
        </div>

        <div className="flex flex-col gap-1.5 rounded-md border bg-muted/40 p-3.5">
          <Skeleton className="h-3 w-40 rounded-sm" />
          <Skeleton className="h-4 w-56 max-w-full rounded-sm" />
          <Skeleton className="h-5 w-44 self-start rounded-sm" />
        </div>

        <div className="flex flex-col gap-1.5">
          <Skeleton className="h-3 w-48 rounded-sm" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-9 flex-1 rounded-sm" />
            <Skeleton className="h-9 w-24 rounded" />
          </div>
        </div>

        <div className="flex flex-col gap-2.5 border-t pt-4">
          {['subtotal', 'admin', 'ppn'].map((key) => (
            <div className="flex items-center justify-between gap-2" key={key}>
              <Skeleton className="h-3.5 w-20 rounded-sm" />
              <Skeleton className="h-3 w-16 rounded-sm" />
            </div>
          ))}
          <div className="flex items-center justify-between gap-2 border-t pt-3">
            <Skeleton className="h-4 w-24 rounded-sm" />
            <Skeleton className="h-6 w-28 rounded-sm" />
          </div>
        </div>

        <Skeleton className="h-11 w-full rounded" />
      </aside>
    </section>
  );
}

/** Skeleton halaman Token AI (/workspace/ai-credits) dengan tab Beli Token aktif. */
export function AiCreditsSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-col gap-4">
        <RingkasanSkeleton />
        <TabMenuSkeleton />
        <PaymentTabsSkeleton />
      </section>
    </div>
  );
}
