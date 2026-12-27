import { Card, Badge } from '@/components/ui/card';
import { SelectBasic } from '@/components/ui/select-basic';
import type { LogSync } from './desktop-sync-data';

export interface SyncLogTableProps {
  logs: LogSync[];
  filter: string;
  onFilterChange: (value: string) => void;
  sources: string[];
}

export function SyncLogTable({
  logs,
  filter,
  onFilterChange,
  sources,
}: SyncLogTableProps) {
  const terlihat =
    filter === 'all' ? logs : logs.filter((l) => l.source === filter);

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/40 px-4 py-4 sm:px-5">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="font-title text-base font-semibold tracking-tight text-foreground">
            Log Sinkronisasi Terbaru
          </h2>
          <Badge tone="emerald">Terenkripsi • Read-Only</Badge>
        </div>
        <div className="flex items-center gap-2">
          <label
            className="whitespace-nowrap font-label text-xs text-muted-foreground"
            htmlFor="sync-source-filter"
          >
            Filter:
          </label>
          <SelectBasic
            aria-label="Filter log berdasarkan sumber database"
            className="w-auto"
            id="sync-source-filter"
            onChange={(e) => onFilterChange(e.target.value)}
            selectClassName="h-8 py-1.5 font-label text-xs"
            value={filter}
          >
            <option value="all">Semua Sumber ({logs.length})</option>
            {sources.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </SelectBasic>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[700px] border-collapse text-left">
          <thead>
            <tr className="border-b">
              <th className="px-5 py-3 font-label text-xs font-normal tracking-wider text-muted-foreground uppercase">
                Waktu &amp; ID
              </th>
              <th className="px-5 py-3 font-label text-xs font-normal tracking-wider text-muted-foreground uppercase">
                Sumber &amp; Direktori
              </th>
              <th className="px-5 py-3 font-label text-xs font-normal tracking-wider text-muted-foreground uppercase">
                Perubahan Terbaca
              </th>
              <th className="px-5 py-3 font-label text-xs font-normal tracking-wider text-muted-foreground uppercase">
                Status
              </th>
              <th className="px-5 py-3 text-right font-label text-xs font-normal tracking-wider text-muted-foreground uppercase">
                Durasi &amp; Ukuran
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {terlihat.map((row) => (
              <tr
                className="transition-colors hover:bg-muted/50"
                data-source={row.source}
                key={row.id}
              >
                <td className="px-5 py-3.5 align-top">
                  <div className="flex flex-col gap-0.5">
                    <span className="font-label text-xs text-foreground tabular-nums">
                      {row.waktu}
                    </span>
                    <span className="font-label text-xs text-muted-foreground tabular-nums">
                      {row.id} • {row.tanggal}
                    </span>
                  </div>
                </td>
                <td className="px-5 py-3.5 align-top">
                  <div className="flex flex-col gap-0.5">
                    <span className="font-sans text-sm font-medium text-foreground">
                      {row.source}
                    </span>
                    <span className="font-label text-xs text-muted-foreground">
                      {row.folder}
                    </span>
                  </div>
                </td>
                <td className="px-5 py-3.5 align-top">
                  <div className="flex flex-col gap-0.5">
                    <span className="font-sans text-sm font-medium text-foreground">
                      {row.perubahan}
                    </span>
                    <span className="font-sans text-sm text-muted-foreground">
                      {row.detail}
                    </span>
                  </div>
                </td>
                <td className="px-5 py-3.5 align-top">
                  <span
                    className={
                      row.status === 'Berhasil'
                        ? 'font-label text-xs font-medium text-emerald-700 dark:text-emerald-300'
                        : 'font-label text-xs font-medium text-amber-700 dark:text-amber-300'
                    }
                  >
                    {row.status}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-right align-top">
                  <div className="flex flex-col items-end gap-0.5">
                    <span className="font-label text-xs text-foreground tabular-nums">
                      {row.durasi}
                    </span>
                    <span className="font-label text-xs text-muted-foreground tabular-nums">
                      {row.ukuran}
                    </span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
