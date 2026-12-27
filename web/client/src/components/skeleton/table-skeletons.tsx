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
            <TableHead className="font-label text-xs tracking-wide">
              <Skeleton className="h-3 w-20 rounded-sm" />
            </TableHead>
            <TableHead className="font-label text-xs tracking-wide">
              <Skeleton className="h-3 w-24 rounded-sm" />
            </TableHead>
            <TableHead className="font-label text-xs tracking-wide">
              <Skeleton className="h-3 w-28 rounded-sm" />
            </TableHead>
            <TableHead className="font-label text-xs tracking-wide">
              <Skeleton className="h-3 w-14 rounded-sm" />
            </TableHead>
            <TableHead className="text-right font-label text-xs tracking-wide">
              <Skeleton className="ml-auto h-3 w-24 rounded-sm" />
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rowKeys.slice(0, rows).map((key) => (
            <TableRow key={key}>
              <TableCell>
                <div className="flex flex-col gap-0.5">
                  <Skeleton className="h-3 w-16 rounded-sm" />
                  <Skeleton className="h-3 w-24 rounded-sm" />
                </div>
              </TableCell>
              <TableCell>
                <div className="flex flex-col gap-0.5">
                  <Skeleton className="h-3.5 w-32 rounded-sm" />
                  <Skeleton className="h-3 w-24 rounded-sm" />
                </div>
              </TableCell>
              <TableCell>
                <div className="flex flex-col gap-0.5">
                  <Skeleton className="h-3.5 w-64 rounded-sm" />
                  <Skeleton className="h-3 w-40 rounded-sm" />
                </div>
              </TableCell>
              <TableCell>
                <Skeleton className="h-3 w-24 rounded-sm" />
              </TableCell>
              <TableCell className="text-right">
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

/** Padanan skeleton untuk SyncLogTable (lebar kolom & padding baris sama). */
export function SyncLogTableSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="overflow-x-auto">
      <Table className="min-w-[700px]">
        <TableHeader>
          <TableRow>
            <TableHead className="font-label text-xs tracking-wide">
              <Skeleton className="h-3 w-20 rounded-sm" />
            </TableHead>
            <TableHead className="font-label text-xs tracking-wide">
              <Skeleton className="h-3 w-28 rounded-sm" />
            </TableHead>
            <TableHead className="font-label text-xs tracking-wide">
              <Skeleton className="h-3 w-28 rounded-sm" />
            </TableHead>
            <TableHead className="font-label text-xs tracking-wide">
              <Skeleton className="h-3 w-14 rounded-sm" />
            </TableHead>
            <TableHead className="text-right font-label text-xs tracking-wide">
              <Skeleton className="ml-auto h-3 w-20 rounded-sm" />
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rowKeys.slice(0, rows).map((key) => (
            <TableRow key={key}>
              <TableCell className="align-top">
                <div className="flex flex-col gap-0.5">
                  <Skeleton className="h-3 w-16 rounded-sm" />
                  <Skeleton className="h-3 w-24 rounded-sm" />
                </div>
              </TableCell>
              <TableCell className="align-top">
                <div className="flex flex-col gap-0.5">
                  <Skeleton className="h-3.5 w-28 rounded-sm" />
                  <Skeleton className="h-3 w-24 rounded-sm" />
                </div>
              </TableCell>
              <TableCell className="align-top">
                <div className="flex flex-col gap-0.5">
                  <Skeleton className="h-3.5 w-40 rounded-sm" />
                  <Skeleton className="h-3.5 w-56 rounded-sm" />
                </div>
              </TableCell>
              <TableCell className="align-top">
                <Skeleton className="h-3 w-20 rounded-sm" />
              </TableCell>
              <TableCell className="align-top text-right">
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
