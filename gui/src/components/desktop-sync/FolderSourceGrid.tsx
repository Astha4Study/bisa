import {
  CheckIcon,
  FolderIcon,
  FolderOpenIcon,
  FolderPlusIcon,
  Trash2Icon,
  XIcon,
} from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { ButtonPrimary, ButtonSecondary } from '@/components/pixel-button';
import { Badge, Card, CardHeader } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { SumberLokal } from './desktop-sync-data';

interface FileLokal {
  name: string;
  path?: string;
  size?: number;
}

export interface FolderSourceGridProps {
  sumber: SumberLokal[];
  aktif: Record<string, boolean>;
  canManage: boolean;
  onToggle: (name: string, checked: boolean) => void;
  onAdd: (folder: string, name: string, files: string[]) => void;
  onDelete?: (name: string) => void;
}

function formatUkuran(bytes?: number) {
  if (bytes == null) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function FolderSourceGrid({
  sumber,
  aktif,
  canManage,
  onToggle,
  onAdd,
  onDelete,
}: FolderSourceGridProps) {
  const [formTerbuka, setFormTerbuka] = useState(false);
  const [pathBaru, setPathBaru] = useState('D:\\Gudang\\stok\\');
  const [fileList, setFileList] = useState<FileLokal[]>([]);
  const [memuatFile, setMemuatFile] = useState(false);

  async function bacaFileFolder(path: string) {
    setMemuatFile(true);
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      const files = await invoke<FileLokal[]>('list_folder_files', { path });
      setFileList(files);
    } catch {
      setFileList([]);
    } finally {
      setMemuatFile(false);
    }
  }

  async function pilihFolder() {
    try {
      const { open } = await import('@tauri-apps/plugin-dialog');
      const hasil = await open({ directory: true, multiple: false });
      if (typeof hasil === 'string' && hasil) {
        setPathBaru(hasil.endsWith('\\') ? hasil : `${hasil}\\`);
        try {
          const { invoke } = await import('@tauri-apps/api/core');
          await invoke('register_folder_root', { folder: hasil });
        } catch {
          // abaikan di fallback browser
        }
        void bacaFileFolder(hasil);
      }
      return;
    } catch {
      // Fallback browser: input folder native
      const input = document.createElement('input');
      input.type = 'file';
      input.setAttribute('webkitdirectory', '');
      input.multiple = true;
      input.onchange = () => {
        const daftar = Array.from(input.files ?? []);
        const rel = daftar[0]?.webkitRelativePath || '';
        const namaFolder = rel.split('/')[0];
        if (namaFolder) setPathBaru(`${namaFolder}\\`);
        setFileList(
          daftar.map((f) => ({
            name: f.name,
            path: f.webkitRelativePath,
            size: f.size,
          })),
        );
      };
      input.click();
    }
  }

  function simpan(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const path = pathBaru.trim() || 'D:\\Gudang\\stok\\';
    const bagian = path.replace(/[\\/]+$/, '').split(/[\\/]/);
    const nama = bagian[bagian.length - 1] || 'folder_lokal';
    onAdd(
      path,
      nama,
      fileList.map((f) => f.path || f.name),
    );
    setFormTerbuka(false);
    setFileList([]);
  }

  return (
    <Card>
      <CardHeader
        action={
          <ButtonPrimary
            className="px-4 py-2"
            disabled={!canManage}
            onClick={() => setFormTerbuka((v) => !v)}
            type="button"
          >
            <FolderPlusIcon className="size-4" />
            <span className="font-label text-xs">Tambah Folder</span>
          </ButtonPrimary>
        }
        subtitle="Tambahkan folder Windows lokal dan centang file yang diizinkan untuk dibaca engine."
        title="Sumber Database & Folder Lokal"
      />

      {!canManage ? (
        <p className="border-b bg-amber-50 px-4 py-2.5 font-sans text-xs text-amber-800 sm:px-5 dark:bg-amber-950/40 dark:text-amber-300">
          Hanya owner dan admin yang dapat mengubah izin sumber lokal.
        </p>
      ) : null}

      {formTerbuka ? (
        <form
          className="flex flex-wrap items-end gap-3 border-b bg-blue-50/40 px-4 py-4 sm:px-5 dark:bg-blue-950/20"
          onSubmit={simpan}
        >
          <div className="flex min-w-[220px] flex-1 flex-col gap-1">
            <label
              className="font-label text-xs text-foreground"
              htmlFor="new-folder-path"
            >
              Path Folder Windows
            </label>
            <div className="flex items-center gap-2">
              <Input
                className="h-9 font-label text-xs"
                id="new-folder-path"
                onChange={(e) => setPathBaru(e.target.value)}
                value={pathBaru}
              />
              <ButtonSecondary
                className="h-9 shrink-0 px-3 py-2"
                onClick={() => void pilihFolder()}
                type="button"
              >
                <FolderOpenIcon className="size-4" />
                <span className="font-label text-xs">Pilih Folder</span>
              </ButtonSecondary>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ButtonPrimary className="px-4 py-2" type="submit">
              <CheckIcon className="size-4" />
              <span className="font-label text-xs">Simpan Folder</span>
            </ButtonPrimary>
            <ButtonSecondary
              className="px-3 py-2"
              onClick={() => setFormTerbuka(false)}
              type="button"
            >
              <XIcon className="size-4" />
              <span className="font-label text-xs">Batal</span>
            </ButtonSecondary>
          </div>
          {memuatFile ? (
            <p className="w-full font-label text-xs text-muted-foreground">
              Membaca daftar file…
            </p>
          ) : fileList.length > 0 ? (
            <div className="w-full rounded-md border bg-card p-3">
              <p className="mb-2 font-label text-xs text-muted-foreground">
                {fileList.length} file terdeteksi di folder ini
              </p>
              <ul className="max-h-40 divide-y overflow-y-auto">
                {fileList.map((f) => (
                  <li
                    className="flex items-center justify-between gap-2 py-1.5"
                    key={f.path || f.name}
                  >
                    <span className="truncate font-label text-xs text-foreground">
                      {f.path || f.name}
                    </span>
                    <span className="shrink-0 font-label text-xs text-muted-foreground tabular-nums">
                      {formatUkuran(f.size)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </form>
      ) : null}

      {sumber.length === 0 ? (
        <p className="px-4 py-8 text-center font-sans text-sm text-muted-foreground sm:px-5">
          Belum ada sumber file. Tekan Tambah Folder untuk memilih folder lokal.
        </p>
      ) : null}

      <div className="grid grid-cols-1 gap-4 p-4 sm:p-5 md:grid-cols-3">
        {sumber.map((s) => {
          const Icon = s.icon;
          return (
            <label
              className="group flex cursor-pointer flex-col"
              key={s.id}
            >
              <div className="relative z-10 -mb-px inline-flex items-center gap-1.5 self-start rounded-t-md border border-b-0 bg-muted/50 px-3 py-1 transition-colors group-hover:border-blue-600/40">
                <FolderIcon className="size-3.5 text-amber-600" />
                <span className="font-label text-xs text-muted-foreground">
                  {s.folder}
                </span>
              </div>
              <div
                className={cn(
                  'flex flex-1 flex-col justify-between gap-3.5 rounded-tr-md rounded-b-md border bg-muted/30 p-4 transition-colors group-hover:border-blue-600/40',
                )}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-sm border bg-card">
                      <Icon className="size-5 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div className="min-w-0">
                      <span className="block truncate font-title text-base font-semibold text-foreground">
                        {s.name}
                      </span>
                      <span className="block truncate font-label text-xs text-muted-foreground">
                        {s.kind}
                      </span>
                    </div>
                  </div>
                  <div className="mt-1 flex shrink-0 items-center gap-1.5">
                    <Checkbox
                      aria-label={s.name}
                      checked={aktif[s.name] ?? true}
                      disabled={!canManage}
                      onChange={(e) => onToggle(s.name, e.target.checked)}
                    />
                    {onDelete ? (
                      <button
                        aria-label={`Hapus ${s.name}`}
                        className="inline-flex size-7 items-center justify-center rounded text-muted-foreground hover:bg-red-50 hover:text-red-600 disabled:opacity-50 dark:hover:bg-red-950/40"
                        disabled={!canManage}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          onDelete(s.name);
                        }}
                        title="Hapus sumber"
                        type="button"
                      >
                        <Trash2Icon className="size-3.5" />
                      </button>
                    ) : null}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-sm border bg-card px-3 py-2">
                  <span className="truncate font-label text-xs text-muted-foreground">
                    {s.schema}
                  </span>
                  <span className="shrink-0 font-label text-xs text-foreground tabular-nums">
                    {s.count}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 border-t pt-1">
                  <span className="font-label text-xs text-muted-foreground">
                    Read-Only
                  </span>
                  <Badge tone="emerald">{s.status}</Badge>
                </div>
              </div>
            </label>
          );
        })}
      </div>
    </Card>
  );
}
