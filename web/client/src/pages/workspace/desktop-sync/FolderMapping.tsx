import {
  DatabaseIcon,
  FolderIcon,
  PencilIcon,
  ServerIcon,
  TableIcon,
} from 'lucide-react';
import { useState } from 'react';
import { ButtonPrimary, ButtonSecondary } from '@/components/pixel-button';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { SelectBasic } from '@/components/ui/select-basic';

const jenisDatabase = [
  { label: 'MySQL', value: 'mysql' },
  { label: 'PostgreSQL', value: 'postgresql' },
  { label: 'SQLite', value: 'sqlite' },
];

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

type StatusSinkron = 'uji' | 'sinkron' | 'gagal';

type DatabaseLokal = {
  id: string;
  nama: string;
  jenis: string;
  host: string;
  port: string;
  database: string;
  status: StatusSinkron;
};

function labelJenis(value: string) {
  return jenisDatabase.find((item) => item.value === value)?.label ?? value;
}

// shortcut: uji koneksi hanya simulasi di browser; ganti ke endpoint uji koneksi saat backend tersedia.
function hostBisaDisinkron(host: string) {
  return host === 'localhost' || host === '127.0.0.1';
}

export default function FolderMapping() {
  const [enabled, setEnabled] = useState<Record<string, boolean>>({
    ...Object.fromEntries(sources.map((source) => [source.name, true])),
  });
  const [sumberDatabase, setSumberDatabase] = useState<DatabaseLokal[]>([]);
  const [dialogBuka, setDialogBuka] = useState(false);
  const [idEdit, setIdEdit] = useState<string | null>(null);
  const [jenis, setJenis] = useState('mysql');
  const [nama, setNama] = useState('');
  const [host, setHost] = useState('localhost');
  const [port, setPort] = useState('3306');
  const [namaDatabase, setNamaDatabase] = useState('');

  function bukaDialog(entri?: DatabaseLokal) {
    setIdEdit(entri?.id ?? null);
    setJenis(entri?.jenis ?? 'mysql');
    setNama(entri?.nama ?? '');
    setHost(entri?.host ?? 'localhost');
    setPort(entri?.port ?? '3306');
    setNamaDatabase(entri?.database ?? '');
    setDialogBuka(true);
  }

  // Database yang lolos uji sinkron dikunci; yang gagal bisa diedit lagi.
  function ujiSinkron(id: string, hostDiuji: string) {
    setTimeout(() => {
      setSumberDatabase((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                status: hostBisaDisinkron(hostDiuji) ? 'sinkron' : 'gagal',
              }
            : item,
        ),
      );
    }, 1200);
  }

  function simpanDatabase() {
    const data = {
      nama: nama.trim() || namaDatabase.trim() || 'Database Lokal',
      jenis,
      host: host.trim() || 'localhost',
      port,
      database: namaDatabase.trim(),
    };

    if (idEdit) {
      const id = idEdit;
      setSumberDatabase((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, ...data, status: 'uji' } : item,
        ),
      );
      setDialogBuka(false);
      ujiSinkron(id, data.host);
      return;
    }

    const id = `db-${Date.now()}`;
    setSumberDatabase((prev) => [...prev, { id, ...data, status: 'uji' }]);
    setDialogBuka(false);
    ujiSinkron(id, data.host);
  }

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
        <ButtonSecondary onClick={() => bukaDialog()} type="button">
          <DatabaseIcon className="size-4" />
          Tambah Database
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

        {sumberDatabase.map((item) => (
          <div className="group flex flex-col" key={item.id}>
            <div className="relative z-10 -mb-px inline-flex items-center gap-1.5 self-start rounded-t-md border border-b-0 bg-muted/40 px-3 py-1 transition-colors group-hover:border-foreground/30">
              <ServerIcon className="size-3.5 text-blue-600 dark:text-blue-400" />
              <span className="font-label text-xs text-muted-foreground">
                {item.host}
                {item.port ? `:${item.port}` : ''}
              </span>
            </div>
            <div className="flex flex-1 flex-col justify-between gap-3.5 rounded-b-md rounded-tr-md border bg-muted/40 p-4 transition-colors group-hover:border-foreground/30">
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-sm border bg-card">
                    <DatabaseIcon className="size-4 text-foreground" />
                  </div>
                  <div className="min-w-0">
                    <span className="block truncate font-title text-sm font-semibold text-foreground">
                      {item.nama}
                    </span>
                    <span className="block truncate font-label text-xs text-muted-foreground">
                      {labelJenis(item.jenis)}
                    </span>
                  </div>
                </div>
                <Checkbox
                  checked={enabled[item.id] ?? false}
                  className="mt-1 shrink-0 data-checked:border-blue-600 data-checked:bg-blue-600 data-checked:text-white dark:data-checked:bg-blue-600"
                  onCheckedChange={(value) =>
                    setEnabled((prev) => ({
                      ...prev,
                      [item.id]: value === true,
                    }))
                  }
                />
              </div>

              <div className="flex items-center justify-between gap-2 rounded-sm border bg-card px-3 py-2">
                <span className="truncate font-label text-xs text-muted-foreground">
                  {item.database || 'Database belum diisi'}
                </span>
                <span className="shrink-0 font-label text-xs tabular-nums text-foreground">
                  {labelJenis(item.jenis)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 border-t pt-1">
                <span className="font-label text-xs text-muted-foreground">
                  {item.status === 'sinkron' ? 'Terkunci' : 'Bisa diedit'}
                </span>
                {item.status === 'uji' ? (
                  <span className="rounded-full bg-blue-50 px-2.5 py-0.5 font-label text-xs text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                    Menguji sinkron…
                  </span>
                ) : null}
                {item.status === 'sinkron' ? (
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-label text-xs text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                    Tersinkron
                  </span>
                ) : null}
                {item.status === 'gagal' ? (
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-red-50 px-2.5 py-0.5 font-label text-xs text-red-700 dark:bg-red-950 dark:text-red-300">
                      Gagal sinkron
                    </span>
                    <ButtonSecondary
                      className="px-2 py-1"
                      onClick={() => bukaDialog(item)}
                      type="button"
                    >
                      <PencilIcon className="size-3.5" />
                      Edit
                    </ButtonSecondary>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        ))}
      </div>

      <AlertDialog onOpenChange={setDialogBuka} open={dialogBuka}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {idEdit ? 'Edit Database Lokal' : 'Tambah Database Lokal'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              Hubungkan database lokalhost (mis. MySQL) supaya agen BISA bisa
              membaca datanya. Koneksi diuji dulu: jika tersinkron datanya
              terkunci, jika gagal bisa diperbaiki dan diuji ulang.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <span className="font-label text-xs text-foreground">
                Jenis Database
              </span>
              <SelectBasic
                className="h-9 w-full rounded-sm"
                items={jenisDatabase}
                onValueChange={(value) => {
                  setJenis(value);
                  setPort(
                    value === 'mysql'
                      ? '3306'
                      : value === 'postgresql'
                        ? '5432'
                        : '',
                  );
                }}
                value={jenis}
              />
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-xs text-foreground">
                Nama Koneksi
              </span>
              <Input
                className="h-9 rounded-sm"
                onChange={(event) => setNama(event.target.value)}
                placeholder="Contoh: Database Toko"
                value={nama}
              />
            </label>

            <div className="grid grid-cols-3 gap-2">
              <label className="col-span-2 flex flex-col gap-1.5">
                <span className="font-label text-xs text-foreground">Host</span>
                <Input
                  className="h-9 rounded-sm"
                  onChange={(event) => setHost(event.target.value)}
                  placeholder="localhost"
                  value={host}
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-xs text-foreground">Port</span>
                <Input
                  className="h-9 rounded-sm tabular-nums"
                  inputMode="numeric"
                  onChange={(event) =>
                    setPort(event.target.value.replace(/\D/g, '').slice(0, 5))
                  }
                  placeholder="3306"
                  value={port}
                />
              </label>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-xs text-foreground">
                Nama Database
              </span>
              <Input
                className="h-9 rounded-sm"
                onChange={(event) => setNamaDatabase(event.target.value)}
                placeholder="Contoh: kasir_umkm"
                value={namaDatabase}
              />
            </label>
          </div>

          <AlertDialogFooter>
            <ButtonSecondary
              onClick={() => setDialogBuka(false)}
              type="button"
            >
              Batal
            </ButtonSecondary>
            <ButtonPrimary onClick={simpanDatabase} type="button">
              <ServerIcon className="size-4" />
              {idEdit ? 'Simpan & Uji Ulang' : 'Tambah & Uji'}
            </ButtonPrimary>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
