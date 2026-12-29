import { CheckIcon, FilePlusIcon, FolderIcon, FolderPlusIcon, LockIcon, Trash2Icon } from "lucide-react";
import { type FormEvent, useState } from "react";
import { ButtonPrimary, ButtonSecondary, IconButton } from "@/components/pixel-button";
import { Badge, Card, CardHeader } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import type { SumberLokal } from "./desktop-sync-data";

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
  onAdd: (folder: string, name: string, files: string[]) => void | Promise<void>;
  onDelete?: (name: string) => void;
}

const ROOT_FOLDER = "C:\\";
const EKSTENSI_DATA = ["csv", "tsv", "xlsx", "xls", "xlsm", "ods", "db", "sqlite", "sqlite3", "mdb", "accdb", "json"];

function fileData(name: string) {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  return EKSTENSI_DATA.includes(ext);
}

function kunciFile(f: FileLokal) {
  return f.path || f.name;
}

function folderDariPath(filePath: string) {
  const idx = Math.max(filePath.lastIndexOf("\\"), filePath.lastIndexOf("/"));
  return idx >= 0 ? filePath.slice(0, idx + 1) : "";
}

function namaFolder(path: string) {
  const bagian = path.replace(/[\\/]+$/, "").split(/[\\/]/);
  return bagian[bagian.length - 1] || "folder_lokal";
}

function formatUkuran(bytes?: number) {
  if (bytes == null) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function FolderSourceGrid({ sumber, aktif, canManage, onToggle, onAdd, onDelete }: FolderSourceGridProps) {
  const [formTerbuka, setFormTerbuka] = useState(false);
  const [pathBaru, setPathBaru] = useState("");
  const [fileList, setFileList] = useState<FileLokal[]>([]);
  const [terpilih, setTerpilih] = useState<Record<string, boolean>>({});

  function pasangFile(files: FileLokal[]) {
    const data = files.filter((f) => fileData(f.name));
    setFileList(data);
    setTerpilih(Object.fromEntries(data.map((f) => [kunciFile(f), true])));
    const folder = folderDariPath(data[0]?.path ?? "");
    if (folder) setPathBaru(folder);
  }

  async function pilihFile() {
    try {
      const { open } = await import("@tauri-apps/plugin-dialog");
      const hasil = await open({
        multiple: true,
        filters: [{ name: "File Data", extensions: EKSTENSI_DATA }],
      });
      const daftar = Array.isArray(hasil) ? hasil : hasil ? [hasil] : [];
      if (daftar.length === 0) return;
      const files = daftar.map((filePath) => ({
        name: filePath.split(/[\\/]/).pop() || filePath,
        path: filePath,
      }));
      const folderUnik = Array.from(new Set(files.map((f) => folderDariPath(f.path)).filter(Boolean)));
      try {
        const { invoke } = await import("@tauri-apps/api/core");
        for (const folder of folderUnik) {
          await invoke("register_folder_root", { folder });
        }
      } catch {
        // abaikan di fallback browser
      }
      pasangFile(files);
      return;
    } catch {
      // Fallback browser: input file native multi-pilih
      const input = document.createElement("input");
      input.type = "file";
      input.multiple = true;
      input.accept = EKSTENSI_DATA.map((ext) => `.${ext}`).join(",");
      input.onchange = () => {
        pasangFile(
          Array.from(input.files ?? []).map((f) => ({
            name: f.name,
            path: f.name,
            size: f.size,
          })),
        );
      };
      input.click();
    }
  }

  async function simpan(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const dipilih = fileList.filter((f) => terpilih[kunciFile(f)] ?? true);
    if (dipilih.length === 0) return;
    const grup = new Map<string, string[]>();
    for (const f of dipilih) {
      const filePath = f.path || f.name;
      const folder = folderDariPath(filePath) || pathBaru || ROOT_FOLDER;
      grup.set(folder, [...(grup.get(folder) ?? []), filePath]);
    }
    for (const [folder, files] of grup) {
      await onAdd(folder, namaFolder(folder), files);
    }
    setFormTerbuka(false);
    setPathBaru("");
    setFileList([]);
    setTerpilih({});
  }

  const jumlahTerpilih = fileList.filter((f) => terpilih[kunciFile(f)] ?? true).length;

  return (
    <Card>
      <CardHeader
        action={
          formTerbuka ? (
            <ButtonSecondary className="px-4 py-2" onClick={() => setFormTerbuka(false)} type="button">
              Batal
            </ButtonSecondary>
          ) : (
            <ButtonPrimary className="px-4 py-2" disabled={!canManage} onClick={() => setFormTerbuka(true)} type="button">
              <FolderPlusIcon className="size-4" />
              <span className="font-label text-xs">Tambah Folder</span>
            </ButtonPrimary>
          )
        }
        subtitle="Tambahkan folder Windows lokal dan centang file yang diizinkan untuk dibaca engine."
        title="Sumber Database & Folder Lokal"
      />

      {!canManage ? <p className="border-b bg-amber-50 px-4 py-2.5 font-sans text-xs text-amber-800 sm:px-5 dark:bg-amber-950/40 dark:text-amber-300">Hanya owner yang dapat mengubah izin sumber lokal.</p> : null}

      {formTerbuka ? (
        <form className="flex flex-wrap items-end gap-3 border-b bg-blue-50/40 px-4 py-4 sm:px-5 dark:bg-blue-950/20" onSubmit={simpan}>
          <div className="flex min-w-55 flex-1 flex-col gap-1">
            <label className="font-label text-xs text-foreground" htmlFor="new-folder-path">
              Path Folder Windows
            </label>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Input className="h-9 cursor-not-allowed bg-muted pr-9 font-label text-xs text-muted-foreground" id="new-folder-path" placeholder="Pilih file untuk mengisi folder otomatis" readOnly value={pathBaru} />
                <LockIcon aria-hidden="true" className="pointer-events-none absolute top-1/2 right-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
              </div>
              <ButtonSecondary className="h-9 shrink-0 px-3 py-2" onClick={() => void pilihFile()} type="button">
                <FilePlusIcon className="size-4" />
                <span className="font-label text-xs">Pilih File</span>
              </ButtonSecondary>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ButtonPrimary className="px-4 py-2" disabled={jumlahTerpilih === 0} type="submit">
              <CheckIcon className="size-4" />
              <span className="font-label text-xs">Simpan</span>
            </ButtonPrimary>
          </div>
          {fileList.length > 0 ? (
            <div className="w-full rounded-md border bg-card p-3">
              <p className="mb-2 font-label text-xs text-muted-foreground">
                {fileList.length} file data dipilih • {jumlahTerpilih} akan disimpan
              </p>
              <ul className="max-h-48 divide-y overflow-y-auto">
                {fileList.map((f) => {
                  const key = kunciFile(f);
                  return (
                    <li className="flex items-center justify-between gap-2 py-1.5" key={key}>
                      <div className="flex min-w-0 items-center gap-2">
                        <Checkbox
                          aria-label={f.name}
                          checked={terpilih[key] ?? true}
                          disabled={!canManage}
                          onChange={(e) =>
                            setTerpilih((prev) => ({
                              ...prev,
                              [key]: e.target.checked,
                            }))
                          }
                        />
                        <span className="truncate font-label text-xs text-foreground">{f.path || f.name}</span>
                      </div>
                      <span className="shrink-0 font-label text-xs text-muted-foreground tabular-nums">{formatUkuran(f.size)}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
        </form>
      ) : null}

      {sumber.length === 0 ? <p className="px-4 py-8 text-center font-sans text-sm text-muted-foreground sm:px-5">Belum ada sumber file. Tekan Tambah Folder untuk memilih file lokal.</p> : null}

      <div className="grid grid-cols-1 gap-4 p-4 sm:p-5 md:grid-cols-3">
        {sumber.map((s) => {
          const Icon = s.icon;
          return (
            <label className="group flex cursor-pointer flex-col" key={s.id}>
              <div className="relative z-10 -mb-px inline-flex items-center gap-1.5 self-start rounded-t-md border border-b-0 bg-muted/40 px-3 py-1 transition-colors group-hover:border-foreground/30">
                <FolderIcon className="size-3.5 text-amber-600 dark:text-amber-400" />
                <span className="font-label text-xs text-muted-foreground">{s.folder}</span>
              </div>
              <div className="flex flex-1 flex-col justify-between gap-3.5 rounded-b-md rounded-tr-md border bg-muted/40 p-4 transition-colors group-hover:border-foreground/30">
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-sm border bg-card">
                      <Icon className="size-4 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div className="min-w-0">
                      <span className="block truncate font-title text-sm font-semibold text-foreground">{s.name}</span>
                      <span className="block truncate font-label text-xs text-muted-foreground">{s.kind}</span>
                    </div>
                  </div>
                  <div className="mt-1 flex shrink-0 items-center gap-1.5">
                    <Checkbox aria-label={s.name} checked={aktif[s.name] ?? true} disabled={!canManage} onChange={(e) => onToggle(s.name, e.target.checked)} />
                    {onDelete ? (
                      <IconButton
                        aria-label={`Hapus ${s.name}`}
                        className="size-7 border-red-900 text-red-600 hover:bg-red-50 hover:text-red-700 dark:border-red-300 dark:text-red-300 dark:hover:bg-red-950/40"
                        disabled={!canManage}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          onDelete(s.name);
                        }}
                        title="Hapus sumber"
                      >
                        <Trash2Icon className="size-3.5" />
                      </IconButton>
                    ) : null}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-sm border bg-card px-3 py-2">
                  <span className="truncate font-label text-xs text-muted-foreground">{s.schema}</span>
                  <span className="shrink-0 font-label text-xs text-foreground tabular-nums">{s.count}</span>
                </div>

                <div className="flex items-center justify-between gap-2 border-t pt-1">
                  <span className="font-label text-xs text-muted-foreground">Read-Only</span>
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
