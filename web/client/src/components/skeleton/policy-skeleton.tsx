import { Skeleton } from '@/components/ui/skeleton';

const ruleRows = ['diskon', 'po', 'wa', 'readonly', 'biaya'];

function WorkspaceIdentitySkeleton() {
  return (
    <section className="overflow-hidden rounded-lg border bg-card shadow-sm">
      <div className="flex flex-col justify-between gap-5 p-5 md:flex-row md:items-center lg:p-6">
        <div className="flex min-w-0 items-start gap-4 sm:items-center">
          <Skeleton className="size-20 shrink-0 rounded-md" />
          <div className="flex min-w-0 flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Skeleton className="h-5 w-36 rounded-sm" />
              <Skeleton className="h-3 w-24 rounded-sm" />
            </div>
            <Skeleton className="h-6 w-56 max-w-full rounded-sm" />
            <Skeleton className="h-3.5 w-72 max-w-full rounded-sm" />
            <Skeleton className="h-3.5 w-64 max-w-full rounded-sm" />
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 md:flex-col md:items-end">
          <Skeleton className="h-9 w-20 rounded" />
          <div className="hidden items-center gap-2.5 rounded-md border bg-muted/40 px-3 py-1.5 sm:flex">
            <Skeleton className="size-7 shrink-0 rounded-sm" />
            <div className="flex flex-col gap-1">
              <Skeleton className="h-3 w-24 rounded-sm" />
              <Skeleton className="h-3 w-20 rounded-sm" />
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col border-t bg-muted/40">
        <div className="grid grid-cols-1 gap-3 px-5 py-3 sm:grid-cols-3 lg:px-6">
          {['perangkat', 'enkripsi', 'agen'].map((key) => (
            <div className="flex min-w-0 items-center gap-2" key={key}>
              <Skeleton className="size-4 shrink-0 rounded-sm" />
              <Skeleton className="h-3 w-16 shrink-0 rounded-sm" />
              <Skeleton className="h-3 w-32 max-w-full rounded-sm" />
            </div>
          ))}
        </div>
        <div className="border-t px-5 py-2 lg:px-6">
          <Skeleton className="h-3 w-80 max-w-full rounded-sm" />
        </div>
      </div>
    </section>
  );
}

function GateRulesOtonomSkeleton() {
  return (
    <section className="flex flex-col rounded-lg border bg-card px-5 pt-5 pb-1 shadow-sm lg:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
        <div className="flex items-center gap-2">
          <Skeleton className="size-4 shrink-0 rounded-sm" />
          <Skeleton className="h-5 w-56 rounded-sm" />
        </div>
        <Skeleton className="h-3 w-32 rounded-sm" />
      </div>

      <div className="divide-y">
        {ruleRows.map((key) => (
          <div
            className="flex flex-wrap items-center justify-between gap-4 py-4"
            key={key}
          >
            <div className="flex flex-col gap-1">
              <Skeleton className="h-4 w-44 max-w-full rounded-sm" />
              <Skeleton className="h-3 w-64 max-w-full rounded-sm" />
            </div>
            <div className="flex items-center gap-3">
              <Skeleton className="h-[30px] w-24 rounded-sm" />
              <Skeleton className="h-[18.4px] w-8 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/** Satu baris tabel hak akses skeleton; dipakai juga saat data staf dimuat. */
export function AccessRightsRowSkeleton() {
  return (
    <tr>
      <td className="py-3.5 pr-4">
        <Skeleton className="h-3.5 w-28 rounded-sm" />
      </td>
      <td className="px-3 py-3.5">
        <Skeleton className="h-3 w-36 rounded-sm" />
      </td>
      <td className="px-3 py-3.5">
        <Skeleton className="h-5 w-24 rounded-sm" />
      </td>
      <td className="px-3 py-3.5">
        <Skeleton className="h-3 w-12 rounded-sm" />
      </td>
      <td className="py-3.5 pl-3">
        <Skeleton className="h-3.5 w-48 max-w-full rounded-sm" />
      </td>
    </tr>
  );
}

function AccessRightsSkeleton() {
  return (
    <section className="flex flex-col rounded-lg border bg-card px-5 pt-5 pb-2 shadow-sm lg:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
        <div className="flex items-center gap-3">
          <Skeleton className="size-11 shrink-0 rounded-md" />
          <div className="flex flex-col gap-1">
            <Skeleton className="h-5 w-40 rounded-sm" />
            <Skeleton className="h-3 w-80 max-w-full rounded-sm" />
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-160 border-collapse text-left">
          <thead>
            <tr className="border-b">
              <th className="py-3 pr-4" scope="col">
                <Skeleton className="h-3 w-14 rounded-sm" />
              </th>
              <th className="px-3 py-3" scope="col">
                <Skeleton className="h-3 w-14 rounded-sm" />
              </th>
              <th className="px-3 py-3" scope="col">
                <Skeleton className="h-3 w-20 rounded-sm" />
              </th>
              <th className="px-3 py-3" scope="col">
                <Skeleton className="h-3 w-14 rounded-sm" />
              </th>
              <th className="py-3 pl-3" scope="col">
                <Skeleton className="h-3 w-12 rounded-sm" />
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            <AccessRightsRowSkeleton />
            <AccessRightsRowSkeleton />
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** Skeleton halaman Pengaturan Policy (/workspace/policy). */
export function PolicySkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <WorkspaceIdentitySkeleton />
      <GateRulesOtonomSkeleton />
      <AccessRightsSkeleton />
    </div>
  );
}
