import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

const rowKeys = ['row-1', 'row-2', 'row-3', 'row-4', 'row-5', 'row-6'];

/** Padanan skeleton untuk ActivityTable (lebar kolom & padding baris sama). */
export function ActivityTableSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="overflow-x-auto">
      <Table className="min-w-[760px]">
        <TableHeader>
          <TableRow>
            <TableHead className="px-5 py-3 font-label text-xs tracking-wide">
              <Skeleton className="h-3 w-20 rounded-sm" />
            </TableHead>
            <TableHead className="px-5 py-3 font-label text-xs tracking-wide">
              <Skeleton className="h-3 w-24 rounded-sm" />
            </TableHead>
            <TableHead className="px-5 py-3 font-label text-xs tracking-wide">
              <Skeleton className="h-3 w-28 rounded-sm" />
            </TableHead>
            <TableHead className="px-5 py-3 font-label text-xs tracking-wide">
              <Skeleton className="h-3 w-14 rounded-sm" />
            </TableHead>
            <TableHead className="px-5 py-3 text-right font-label text-xs tracking-wide">
              <Skeleton className="ml-auto h-3 w-24 rounded-sm" />
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rowKeys.slice(0, rows).map((key) => (
            <TableRow key={key}>
              <TableCell className="px-5 py-3.5">
                <div className="flex flex-col gap-0.5">
                  <Skeleton className="h-3 w-16 rounded-sm" />
                  <Skeleton className="h-3 w-24 rounded-sm" />
                </div>
              </TableCell>
              <TableCell className="px-5 py-3.5">
                <div className="flex flex-col gap-0.5">
                  <Skeleton className="h-3.5 w-32 rounded-sm" />
                  <Skeleton className="h-3 w-24 rounded-sm" />
                </div>
              </TableCell>
              <TableCell className="px-5 py-3.5">
                <div className="flex flex-col gap-0.5">
                  <Skeleton className="h-3.5 w-64 rounded-sm" />
                  <Skeleton className="h-3 w-40 rounded-sm" />
                </div>
              </TableCell>
              <TableCell className="px-5 py-3.5">
                <Skeleton className="h-3 w-24 rounded-sm" />
              </TableCell>
              <TableCell className="px-5 py-3.5 text-right">
                <div className="flex flex-col items-end gap-0.5">
                  <Skeleton className="h-3 w-12 rounded-sm" />
                  <Skeleton className="h-3 w-16 rounded-sm" />
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

/** Padanan skeleton untuk RecentActivityTable (lebar kolom & padding baris sama). */
export function RecentActivityTableSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <>
      <ul className="divide-y md:hidden">
        {rowKeys.slice(0, rows).map((key) => (
          <li className="flex flex-col gap-1.5 px-5 py-3" key={key}>
            <div className="flex items-start justify-between gap-3">
              <Skeleton className="h-3.5 w-36 rounded-sm" />
              <Skeleton className="h-5 w-24 shrink-0 rounded-full" />
            </div>
            <Skeleton className="h-3 w-full max-w-64 rounded-sm" />
            <Skeleton className="h-3 w-24 rounded-sm" />
          </li>
        ))}
      </ul>
      <div className="hidden overflow-x-auto md:block">
        <Table className="min-w-[760px]">
          <TableHeader>
            <TableRow>
              <TableHead className="px-5 py-3 font-label text-xs tracking-wide">
                <Skeleton className="h-3 w-20 rounded-sm" />
              </TableHead>
              <TableHead className="px-5 py-3 font-label text-xs tracking-wide">
                <Skeleton className="h-3 w-16 rounded-sm" />
              </TableHead>
              <TableHead className="px-5 py-3 font-label text-xs tracking-wide">
                <Skeleton className="h-3 w-14 rounded-sm" />
              </TableHead>
              <TableHead className="px-5 py-3 text-right font-label text-xs tracking-wide">
                <Skeleton className="ml-auto h-3 w-14 rounded-sm" />
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rowKeys.slice(0, rows).map((key) => (
              <TableRow key={key}>
                <TableCell className="px-5 py-3.5">
                  <Skeleton className="h-3.5 w-44 rounded-sm" />
                </TableCell>
                <TableCell className="px-5 py-3.5">
                  <Skeleton className="h-3.5 w-64 max-w-full rounded-sm" />
                </TableCell>
                <TableCell className="px-5 py-3.5">
                  <Skeleton className="h-5 w-24 rounded-full" />
                </TableCell>
                <TableCell className="px-5 py-3.5 text-right">
                  <Skeleton className="ml-auto h-3 w-24 rounded-sm" />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}

/** Padanan skeleton untuk SyncLogTable (lebar kolom & padding baris sama). */
export function SyncLogTableSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="overflow-x-auto">
      <Table className="min-w-[700px]">
        <TableHeader>
          <TableRow>
            <TableHead className="px-5 py-3 font-label text-xs tracking-wide">
              <Skeleton className="h-3 w-20 rounded-sm" />
            </TableHead>
            <TableHead className="px-5 py-3 font-label text-xs tracking-wide">
              <Skeleton className="h-3 w-28 rounded-sm" />
            </TableHead>
            <TableHead className="px-5 py-3 font-label text-xs tracking-wide">
              <Skeleton className="h-3 w-28 rounded-sm" />
            </TableHead>
            <TableHead className="px-5 py-3 font-label text-xs tracking-wide">
              <Skeleton className="h-3 w-14 rounded-sm" />
            </TableHead>
            <TableHead className="px-5 py-3 text-right font-label text-xs tracking-wide">
              <Skeleton className="ml-auto h-3 w-20 rounded-sm" />
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rowKeys.slice(0, rows).map((key) => (
            <TableRow key={key}>
              <TableCell className="px-5 py-3.5 align-top">
                <div className="flex flex-col gap-0.5">
                  <Skeleton className="h-3 w-16 rounded-sm" />
                  <Skeleton className="h-3 w-24 rounded-sm" />
                </div>
              </TableCell>
              <TableCell className="px-5 py-3.5 align-top">
                <div className="flex flex-col gap-0.5">
                  <Skeleton className="h-3.5 w-28 rounded-sm" />
                  <Skeleton className="h-3 w-24 rounded-sm" />
                </div>
              </TableCell>
              <TableCell className="px-5 py-3.5 align-top">
                <div className="flex flex-col gap-0.5">
                  <Skeleton className="h-3.5 w-40 rounded-sm" />
                  <Skeleton className="h-3.5 w-56 rounded-sm" />
                </div>
              </TableCell>
              <TableCell className="px-5 py-3.5 align-top">
                <Skeleton className="h-3 w-20 rounded-sm" />
              </TableCell>
              <TableCell className="px-5 py-3.5 align-top text-right">
                <div className="flex flex-col items-end gap-0.5">
                  <Skeleton className="h-3 w-10 rounded-sm" />
                  <Skeleton className="h-3 w-12 rounded-sm" />
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
