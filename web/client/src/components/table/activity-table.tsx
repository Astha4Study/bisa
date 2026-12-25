import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';

export type AuditStatus = 'approved' | 'pending' | 'rejected';

export type AuditEntry = {
  id: string;
  time: string;
  date: string;
  agent: string;
  source: string;
  action: string;
  detail: string;
  status: AuditStatus;
  cost: string;
  tokens: string;
};

const statusStyles: Record<AuditStatus, string> = {
  approved: 'text-emerald-700 dark:text-emerald-300',
  pending: 'text-amber-700 dark:text-amber-300',
  rejected: 'text-red-600 dark:text-red-400',
};

const statusLabels: Record<AuditStatus, string> = {
  approved: 'Disetujui Owner',
  pending: 'Menunggu Validasi',
  rejected: 'Ditolak Owner',
};

export function ActivityTable({ entries }: { entries: AuditEntry[] }) {
  return (
    <div className="overflow-x-auto">
      <Table className="min-w-[760px]">
        <TableHeader>
          <TableRow>
            <TableHead className="font-label text-xs tracking-wide">
              Waktu &amp; ID
            </TableHead>
            <TableHead className="font-label text-xs tracking-wide">
              Agen &amp; Sumber
            </TableHead>
            <TableHead className="font-label text-xs tracking-wide">
              Aksi Operasional
            </TableHead>
            <TableHead className="font-label text-xs tracking-wide">
              Status
            </TableHead>
            <TableHead className="text-right font-label text-xs tracking-wide">
              Pemakaian &amp; Biaya
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {entries.map((entry) => (
            <TableRow
              className={cn(
                entry.status === 'pending' && 'bg-amber-50/40 hover:bg-amber-50/70 dark:bg-amber-950/15',
              )}
              key={entry.id}
            >
              <TableCell>
                <div className="flex flex-col gap-0.5">
                  <span className="font-label text-xs tabular-nums text-foreground">
                    {entry.time}
                  </span>
                  <span className="font-label text-xs tabular-nums text-muted-foreground">
                    #{entry.id} • {entry.date}
                  </span>
                </div>
              </TableCell>
              <TableCell>
                <div className="flex flex-col gap-0.5">
                  <span className="font-title text-sm font-semibold text-foreground">
                    {entry.agent}
                  </span>
                  <span className="font-label text-xs text-muted-foreground">
                    {entry.source}
                  </span>
                </div>
              </TableCell>
              <TableCell>
                <div className="flex flex-col gap-0.5">
                  <span className="font-sans text-sm font-medium text-foreground">
                    {entry.action}
                  </span>
                  <span
                    className={cn(
                      'font-label text-xs',
                      entry.status === 'pending'
                        ? statusStyles.pending
                        : 'text-muted-foreground',
                    )}
                  >
                    {entry.detail}
                  </span>
                </div>
              </TableCell>
              <TableCell>
                <span
                  className={cn(
                    'whitespace-nowrap font-label text-xs font-medium',
                    statusStyles[entry.status],
                  )}
                >
                  {statusLabels[entry.status]}
                </span>
              </TableCell>
              <TableCell className="text-right">
                <div className="flex flex-col items-end gap-0.5">
                  <span className="font-label text-xs tabular-nums text-foreground">
                    {entry.cost}
                  </span>
                  <span className="font-label text-xs tabular-nums text-muted-foreground">
                    {entry.tokens}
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
