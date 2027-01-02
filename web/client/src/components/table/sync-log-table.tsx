import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';

export type SyncStatus = 'success' | 'pending' | 'failed';

export type SyncLogEntry = {
  id: string;
  time: string;
  date: string;
  source: string;
  folder: string;
  change: string;
  detail: string;
  status: SyncStatus;
  duration: string;
  size: string;
};

const statusStyles: Record<SyncStatus, string> = {
  success: 'text-emerald-700 dark:text-emerald-300',
  pending: 'text-amber-700 dark:text-amber-300',
  failed: 'text-red-700 dark:text-red-300',
};

const statusLabels: Record<SyncStatus, string> = {
  success: 'Berhasil',
  pending: 'Menunggu Gate',
  failed: 'Gagal',
};

export function SyncLogTable({ entries }: { entries: SyncLogEntry[] }) {
  return (
    <div className="overflow-x-auto">
      <Table className="min-w-[700px]">
        <TableHeader>
          <TableRow>
            <TableHead className="px-5 py-3 font-label text-xs tracking-wide">
              Waktu &amp; ID
            </TableHead>
            <TableHead className="px-5 py-3 font-label text-xs tracking-wide">
              Sumber &amp; Direktori
            </TableHead>
            <TableHead className="px-5 py-3 font-label text-xs tracking-wide">
              Perubahan Terbaca
            </TableHead>
            <TableHead className="px-5 py-3 font-label text-xs tracking-wide">
              Status
            </TableHead>
            <TableHead className="px-5 py-3 text-right font-label text-xs tracking-wide">
              Durasi &amp; Ukuran
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {entries.map((entry) => (
            <TableRow key={entry.id}>
              <TableCell className="px-5 py-3.5 align-top">
                <div className="flex flex-col gap-0.5">
                  <span className="font-label text-xs tabular-nums text-foreground">
                    {entry.time}
                  </span>
                  <span className="font-label text-xs tabular-nums text-muted-foreground">
                    #{entry.id} • {entry.date}
                  </span>
                </div>
              </TableCell>
              <TableCell className="px-5 py-3.5 align-top">
                <div className="flex flex-col gap-0.5">
                  <span className="font-sans text-sm font-medium text-foreground">
                    {entry.source}
                  </span>
                  <span className="font-label text-xs text-muted-foreground">
                    {entry.folder}
                  </span>
                </div>
              </TableCell>
              <TableCell className="px-5 py-3.5 align-top">
                <div className="flex flex-col gap-0.5">
                  <span className="font-sans text-sm font-medium text-foreground">
                    {entry.change}
                  </span>
                  <span className="font-sans text-sm text-muted-foreground">
                    {entry.detail}
                  </span>
                </div>
              </TableCell>
              <TableCell className="px-5 py-3.5 align-top">
                <span
                  className={cn(
                    'whitespace-nowrap font-label text-xs font-medium',
                    statusStyles[entry.status],
                  )}
                >
                  {statusLabels[entry.status]}
                </span>
              </TableCell>
              <TableCell className="px-5 py-3.5 align-top text-right">
                <div className="flex flex-col items-end gap-0.5">
                  <span className="font-label text-xs tabular-nums text-foreground">
                    {entry.duration}
                  </span>
                  <span className="font-label text-xs tabular-nums text-muted-foreground">
                    {entry.size}
                  </span>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
