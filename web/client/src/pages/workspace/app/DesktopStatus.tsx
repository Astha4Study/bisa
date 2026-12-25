import {
  DatabaseIcon,
  FileSpreadsheetIcon,
  ReceiptTextIcon,
} from 'lucide-react';
import { useState } from 'react';
import { Checkbox } from '@/components/ui/checkbox';

const sources = [
  {
    name: 'kasir_umkm.db',
    meta: 'C:\\BISA\\pos\\ • 1,420 baris',
    icon: DatabaseIcon,
  },
  {
    name: 'laporan_penjualan.xlsx',
    meta: 'D:\\Toko\\Rekap\\ • 312 baris',
    icon: FileSpreadsheetIcon,
  },
  {
    name: 'faktur_pemasok.db',
    meta: 'C:\\BISA\\faktur\\ • 89 faktur',
    icon: ReceiptTextIcon,
  },
];

export default function DesktopStatus() {
  const [enabled, setEnabled] = useState<Record<string, boolean>>(
    Object.fromEntries(sources.map((source) => [source.name, true])),
  );

  return (
    <section className="flex h-full flex-col justify-between gap-4 rounded-lg border bg-card p-5 shadow-sm lg:col-span-5 lg:p-6">
      <div className="flex flex-col gap-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-title text-base font-semibold tracking-tight text-foreground">
            Sinkronisasi Desktop (.exe)
          </h2>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
            <span
              aria-hidden="true"
              className="size-1.5 rounded-full bg-emerald-500"
            />
            <span className="font-label text-xs">Aktif</span>
          </span>
        </div>

        <div className="flex flex-col gap-2.5">
          {sources.map((source) => (
            <div
              className="flex items-center justify-between gap-3 rounded-md border bg-muted/40 p-3"
              key={source.name}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <source.icon
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted-foreground"
                />
                <div className="min-w-0">
                  <span className="block truncate font-label text-sm text-foreground">
                    {source.name}
                  </span>
                  <span className="block truncate font-label text-xs tabular-nums text-muted-foreground">
                    {source.meta}
                  </span>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-label text-xs text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  Synced
                </span>
                <Checkbox
                  checked={enabled[source.name]}
                  className="data-checked:border-blue-600 data-checked:bg-blue-600 data-checked:text-white dark:data-checked:bg-blue-600"
                  onCheckedChange={(value) =>
                    setEnabled((prev) => ({
                      ...prev,
                      [source.name]: value === true,
                    }))
                  }
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
        <span className="whitespace-nowrap font-label text-xs text-muted-foreground">
          Read-Only • AES-256
        </span>
        <span className="whitespace-nowrap font-label text-xs tabular-nums text-foreground">
          2 mnt lalu
        </span>
      </div>
    </section>
  );
}
