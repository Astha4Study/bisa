import {
  DatabaseIcon,
  FolderIcon,
  FolderPlusIcon,
  TableIcon,
} from 'lucide-react';
import { useState } from 'react';
import { ButtonSecondary } from '@/components/pixel-button';
import { Checkbox } from '@/components/ui/checkbox';

const sources = [
  {
    folder: 'C:\\BISA\\pos\\',
    name: 'kasir_umkm.db',
    kind: 'SQLite POS Utama',
    schema: 'tbl_transaksi, tbl_item',
    count: '1,420 baris',
    icon: DatabaseIcon,
    iconClass: 'text-foreground',
  },
  {
    folder: 'D:\\Toko\\Rekap\\',
    name: 'laporan_penjualan.xlsx',
    kind: 'Rekap Penjualan Excel',
    schema: 'Sheet: Harian, Stok',
    count: '312 baris',
    icon: TableIcon,
    iconClass: 'text-emerald-600 dark:text-emerald-400',
  },
  {
    folder: 'C:\\BISA\\faktur\\',
    name: 'faktur_pemasok.db',
    kind: 'Database Tagihan',
    schema: 'tbl_tagihan, tbl_vendor',
    count: '89 faktur',
    icon: DatabaseIcon,
    iconClass: 'text-foreground',
  },
];

export default function FolderMapping() {
  const [enabled, setEnabled] = useState<Record<string, boolean>>(
    Object.fromEntries(sources.map((source) => [source.name, true])),
  );

  return (
    <section className="overflow-hidden rounded-lg border bg-card shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/40 px-5 py-4 lg:px-6">
        <div className="flex flex-col gap-0.5">
          <h2 className="font-title text-base font-semibold tracking-tight text-foreground">
            Sumber Database &amp; Folder Lokal
          </h2>
          <span className="font-sans text-sm text-muted-foreground">
            Centang sumber data yang diizinkan untuk dibaca oleh agen BISA.
          </span>
        </div>
        <ButtonSecondary type="button">
          <FolderPlusIcon className="size-4" />
          Tambah Folder
        </ButtonSecondary>
      </div>

      <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-3 lg:p-6">
        {sources.map((source) => (
          <div className="group flex flex-col" key={source.name}>
            <div className="relative z-10 -mb-px inline-flex items-center gap-1.5 self-start rounded-t-md border border-b-0 bg-muted/40 px-3 py-1 transition-colors group-hover:border-foreground/30">
              <FolderIcon className="size-3.5 text-amber-600 dark:text-amber-400" />
              <span className="font-label text-xs text-muted-foreground">
                {source.folder}
              </span>
            </div>
            <div className="flex flex-1 flex-col justify-between gap-3.5 rounded-b-md rounded-tr-md border bg-muted/40 p-4 transition-colors group-hover:border-foreground/30">
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-sm border bg-card">
                    <source.icon className={`size-4 ${source.iconClass}`} />
                  </div>
                  <div className="min-w-0">
                    <span className="block truncate font-title text-sm font-semibold text-foreground">
                      {source.name}
                    </span>
                    <span className="block truncate font-label text-xs text-muted-foreground">
                      {source.kind}
                    </span>
                  </div>
                </div>
                <Checkbox
                  checked={enabled[source.name]}
                  className="mt-1 shrink-0 data-checked:border-blue-600 data-checked:bg-blue-600 data-checked:text-white dark:data-checked:bg-blue-600"
                  onCheckedChange={(value) =>
                    setEnabled((prev) => ({
                      ...prev,
                      [source.name]: value === true,
                    }))
                  }
                />
              </div>

              <div className="flex items-center justify-between gap-2 rounded-sm border bg-card px-3 py-2">
                <span className="truncate font-label text-xs text-muted-foreground">
                  {source.schema}
                </span>
                <span className="shrink-0 font-label text-xs tabular-nums text-foreground">
                  {source.count}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 border-t pt-1">
                <span className="font-label text-xs text-muted-foreground">
                  Read-Only
                </span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-label text-xs text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  Synced
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
