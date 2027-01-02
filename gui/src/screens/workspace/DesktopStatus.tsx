import { useEffect, useState } from 'react';
import { HardDriveIcon, MonitorSmartphoneIcon } from 'lucide-react';
import { ikonUntukFile } from '@/components/desktop-sync/desktop-sync-data';
import {
  type DesktopSourceItem,
  listDesktopSourcesRequest,
  type OverviewDesktop,
} from '@/lib/api';
import type { Screen } from '@/lib/nav';
import { formatJumlah, formatWaktuWIB } from '@/lib/overview-format';

const kelasTab =
  'flex h-8 max-w-full shrink-0 items-center gap-1.5 rounded-t-lg border border-b-0 px-3 font-label text-xs';

function kelompokkan(sources: DesktopSourceItem[]) {
  const peta = new Map<string, DesktopSourceItem[]>();
  for (const source of sources) {
    const folder = source.folder || 'Lokal';
    const isi = peta.get(folder);
    if (isi) isi.push(source);
    else peta.set(folder, [source]);
  }
  return [...peta];
}

function Folder({
  tab,
  children,
}: {
  tab: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex w-full flex-col">
      <div className="relative z-10 -mb-px flex items-end gap-1 overflow-x-auto">
        {tab}
      </div>
      <div className="rounded-lg rounded-tl-none border bg-muted p-1">
        <div className="rounded-md border bg-card">{children}</div>
      </div>
    </div>
  );
}

export function DesktopStatus({
  desktop,
  onNavigate,
}: {
  desktop: OverviewDesktop | null;
  onNavigate?: (screen: Screen) => void;
}) {
  const total = desktop?.sources_total ?? 0;
  const aktif = desktop?.sources_active ?? 0;
  const baris = desktop?.rows_total ?? 0;
  const terakhir = desktop?.last_sync_at ?? null;
  const badge =
    total === 0 ? 'Belum ada' : aktif === total ? 'Aktif' : `${aktif} / ${total} aktif`;

  const [sources, setSources] = useState<DesktopSourceItem[]>([]);
  const [memuatSumber, setMemuatSumber] = useState(true);
  const [folderDipilih, setFolderDipilih] = useState<string | null>(null);

  useEffect(() => {
    let aktifMuatan = true;
    listDesktopSourcesRequest()
      .then((rows) => {
        if (aktifMuatan) setSources(rows);
      })
      .catch(() => {
        if (aktifMuatan) setSources([]);
      })
      .finally(() => {
        if (aktifMuatan) setMemuatSumber(false);
      });
    return () => {
      aktifMuatan = false;
    };
  }, []);

  const folders = kelompokkan(sources);
  const terbuka = folders.find(([nama]) => nama === folderDipilih) ?? folders[0];

  const ringkasan = [
    { label: 'Sumber terbaca', nilai: `${aktif} / ${total}` },
    { label: 'Baris tersinkron', nilai: formatJumlah(baris) },
    { label: 'Sinkron terakhir', nilai: formatWaktuWIB(terakhir, true) },
  ];

  return (
    <section className="flex h-full flex-col gap-4 rounded-lg border bg-card p-5 shadow-sm lg:col-span-5 lg:p-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-title text-base font-semibold tracking-tight text-foreground">
          Status BISA Desktop
        </h2>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 ${
            total > 0
              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
              : 'text-muted-foreground'
          }`}
        >
          <span
            aria-hidden="true"
            className={`size-1.5 rounded-full ${total > 0 ? 'bg-emerald-500' : 'bg-current opacity-60'}`}
          />
          <span className="font-label text-xs">{badge}</span>
        </span>
      </div>

      <dl className="grid grid-cols-2 divide-x rounded-lg border sm:grid-cols-[1fr_1fr_1.4fr]">
        {ringkasan.map((item, i) => (
          <div
            className={`flex min-w-0 flex-col gap-1 px-3 py-2.5 ${i === 2 ? 'col-span-2 border-t sm:col-span-1 sm:border-t-0' : ''}`}
            key={item.label}
          >
            <dt className="font-sans text-xs text-muted-foreground">
              {item.label}
            </dt>
            <dd
              className={`font-title font-semibold tabular-nums text-foreground ${i === 2 ? 'text-sm' : 'text-lg'}`}
            >
              {item.nilai}
            </dd>
          </div>
        ))}
      </dl>

      {memuatSumber ? (
        <Folder tab={<span className={`${kelasTab} bg-muted`}>Memuat data</span>}>
          <div className="flex flex-col gap-3 p-3">
            <div className="h-4 w-full animate-pulse rounded-sm bg-muted" />
            <div className="h-4 w-3/5 animate-pulse rounded-sm bg-muted" />
          </div>
        </Folder>
      ) : !terbuka ? (
        <Folder
          tab={<span className={`${kelasTab} bg-muted`}>Folder kosong</span>}
        >
          <p className="px-4 py-5 text-center font-sans text-xs text-muted-foreground">
            Belum ada data terbaca. Tambahkan folder atau database lewat tautan di
            bawah.
          </p>
        </Folder>
      ) : (
        <Folder
          tab={folders.map(([nama, isi]) => {
            const dipilih = nama === terbuka[0];
            return (
              <button
                aria-pressed={dipilih}
                className={`${kelasTab} focus-visible:outline-2 focus-visible:-outline-offset-2 ${dipilih ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                key={nama}
                onClick={() => setFolderDipilih(nama)}
                title={nama}
                type="button"
              >
                <span className="truncate">{nama}</span>
                <span className="shrink-0 tabular-nums opacity-60">
                  {isi.length}
                </span>
              </button>
            );
          })}
        >
          <ul className="max-h-40 divide-y overflow-y-auto">
            {terbuka[1].map((source) => {
              const Ikon = ikonUntukFile(source.file_name);
              return (
                <li
                  className="flex min-w-0 items-center gap-2.5 px-3 py-2"
                  key={source.id}
                >
                  <Ikon
                    aria-hidden="true"
                    className="size-4 shrink-0 text-muted-foreground"
                  />
                  <span
                    className="truncate font-label text-xs text-foreground"
                    title={source.file_name}
                  >
                    {source.file_name}
                  </span>
                </li>
              );
            })}
          </ul>
        </Folder>
      )}

      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <span className="inline-flex items-center gap-2 font-label text-xs text-muted-foreground">
          <HardDriveIcon aria-hidden="true" className="size-4" />
          Ringkasan server BISA Desktop
        </span>
        <button
          className="inline-flex items-center gap-1.5 font-label text-xs text-foreground underline-offset-4 hover:underline"
          onClick={() => onNavigate?.('desktop-sync')}
          type="button"
        >
          <MonitorSmartphoneIcon aria-hidden="true" className="size-3.5" />
          Kelola Folder &amp; Database
        </button>
      </div>
    </section>
  );
}
