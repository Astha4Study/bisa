import { Skeleton } from '@/components/ui/skeleton';

const tabItems = ['profile', 'security', 'devices'];
const formFields = ['nama', 'jenis', 'email', 'usaha'];

/** Skeleton halaman Pengaturan Akun (/workspace/settings). */
export function SettingsSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-col justify-between gap-4 rounded-lg border bg-card p-4 shadow-sm sm:flex-row sm:items-center lg:p-5">
        <div className="flex min-w-0 items-center gap-4">
          <Skeleton className="size-16 shrink-0 rounded-md" />
          <div className="flex min-w-0 flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Skeleton className="h-5 w-44 rounded-sm" />
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
            <Skeleton className="h-3.5 w-64 max-w-full rounded-sm" />
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          <Skeleton className="h-[30px] w-40 rounded-sm" />
          <Skeleton className="h-[30px] w-36 rounded-sm" />
        </div>
      </section>

      <div className="inline-flex flex-wrap items-center gap-1 self-start rounded-md border bg-muted/40 p-1">
        {tabItems.map((key) => (
          <Skeleton className="h-8 w-32 rounded-sm" key={key} />
        ))}
      </div>

      <section className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        <div className="flex flex-col gap-5 rounded-lg border bg-card p-5 shadow-sm lg:col-span-8 lg:p-6">
          <div className="flex items-center justify-between gap-3 border-b pb-3">
            <div className="flex flex-col gap-1">
              <Skeleton className="h-5 w-48 rounded-sm" />
              <Skeleton className="h-3.5 w-72 max-w-full rounded-sm" />
            </div>
            <Skeleton className="h-5 w-24 shrink-0 rounded-full" />
          </div>

          <div className="flex flex-col gap-3">
            <Skeleton className="h-3 w-20 rounded-sm" />
            <div className="flex flex-wrap items-center gap-3.5">
              <Skeleton className="size-12 shrink-0 rounded-md" />
              <Skeleton className="h-3 w-64 max-w-full rounded-sm" />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {formFields.map((key) => (
              <div className="flex flex-col gap-1.5" key={key}>
                <Skeleton className="h-3 w-24 rounded-sm" />
                <Skeleton className="h-10 w-full rounded-sm" />
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
            <Skeleton className="h-3 w-36 rounded-sm" />
            <Skeleton className="h-9 w-44 rounded" />
          </div>
        </div>

        <div className="flex flex-col gap-5 lg:col-span-4">
          <div className="flex flex-col gap-4 rounded-lg border bg-card p-5 shadow-sm">
            <div className="flex items-center gap-2 border-b pb-3">
              <Skeleton className="size-4 shrink-0 rounded-sm" />
              <Skeleton className="h-5 w-40 rounded-sm" />
            </div>

            {['bahasa', 'zona-waktu'].map((key) => (
              <div className="flex flex-col gap-1.5" key={key}>
                <Skeleton className="h-3 w-28 rounded-sm" />
                <Skeleton className="h-9 w-full rounded-sm" />
              </div>
            ))}

            <div className="flex items-start gap-2.5 rounded-md border bg-muted/40 p-3">
              <Skeleton className="mt-0.5 size-4 shrink-0 rounded-sm" />
              <div className="flex flex-1 flex-col gap-1">
                <Skeleton className="h-3 w-full rounded-sm" />
                <Skeleton className="h-3 w-4/5 rounded-sm" />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
