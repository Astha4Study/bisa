import {
  DatabaseIcon,
  FileSpreadsheetIcon,
  ReceiptTextIcon,
} from 'lucide-react';
import { useState } from 'react';
import { ButtonSecondary } from '@/components/pixel-button';
import { Badge } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import type { Screen } from '@/lib/nav';

const sources = [
  {
    name: 'kasir_umkm.db',
    folder: 'C:\\BISA\\pos\\',
    meta: 'tbl_transaksi, tbl_item • 1.420 baris',
    icon: DatabaseIcon,
  },
  {
    name: 'laporan_penjualan.xlsx',
    folder: 'D:\\Toko\\Rekap\\',
    meta: 'Sheet Harian, Stok • 312 baris',
    icon: FileSpreadsheetIcon,
  },
  {
    name: 'faktur_pemasok.db',
    folder: 'C:\\BISA\\faktur\\',
    meta: 'tbl_tagihan, tbl_vendor • 89 faktur',
    icon: ReceiptTextIcon,
  },
];

export function DatabaseSources({
  onNavigate,
}: {
  onNavigate?: (screen: Screen) => void;
}) {
  const [aktif, setAktif] = useState<Record<string, boolean>>(
    Object.fromEntries(sources.map((source) => [source.name, true])),
  );

  return (
    <section className="flex h-full flex-col justify-between gap-4 rounded-lg border bg-card p-5 shadow-sm lg:col-span-5 lg:p-6">
      <div className="flex flex-col gap-3.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="font-title text-base font-semibold tracking-tight text-foreground">
              Sumber Database Lokal
            </h2>
            <span className="font-sans text-sm text-muted-foreground">
              Database &amp; berkas yang diizinkan untuk dibaca agen
            </span>
          </div>
          <Badge tone="emerald">Read-Only</Badge>
        </div>

        <div className="flex flex-col gap-3">
          {sources.map((source) => {
            const Icon = source.icon;
            return (
              <div className="group" key={source.name}>
                <div className="relative z-10 -mb-px inline-flex items-center gap-1.5 rounded-t-md border border-b-0 bg-muted/50 px-2.5 py-1 font-label text-xs text-muted-foreground transition-colors group-hover:border-blue-600/40">
                  {source.folder}
                </div>
                <div className="flex items-center justify-between gap-3 rounded-tr-md rounded-b-md border bg-muted/30 p-3 transition-colors group-hover:border-blue-600/40">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-sm border bg-card">
                      <Icon className="size-4 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div className="min-w-0">
                      <span className="block truncate font-label text-sm text-foreground">
                        {source.name}
                      </span>
                      <span className="block truncate font-label text-xs text-muted-foreground">
                        {source.meta}
                      </span>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge tone="emerald">Synced</Badge>
                    <Checkbox
                      aria-label={source.name}
                      checked={aktif[source.name] ?? true}
                      onChange={(e) =>
                        setAktif((prev) => ({
                          ...prev,
                          [source.name]: e.target.checked,
                        }))
                      }
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
        <span className="whitespace-nowrap font-label text-xs text-muted-foreground">
          Read-Only • AES-256 • 16:30 WIB
        </span>
        <ButtonSecondary
          className="px-3 py-1.5 text-xs"
          onClick={() => onNavigate?.('desktop-sync')}
          type="button"
        >
          Kelola Sumber
        </ButtonSecondary>
      </div>
    </section>
  );
}
