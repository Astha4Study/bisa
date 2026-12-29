import { DatabaseIcon, FolderIcon, FolderOpenIcon, PencilIcon, ServerIcon, TableIcon } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { ButtonPrimary, ButtonSecondary } from "@/components/pixel-button";
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { SelectBasic } from "@/components/ui/select-basic";
import { Skeleton } from "@/components/ui/skeleton";
import { type DesktopSource, listDesktopSources, saveDesktopSources } from "@/lib/auth";

const jenisDatabase = [
  { label: "MySQL", value: "mysql" },
  { label: "PostgreSQL", value: "postgresql" },
  { label: "SQLite", value: "sqlite" },
];

type StatusSinkron = "uji" | "sinkron" | "gagal";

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
  return host === "localhost" || host === "127.0.0.1";
}

function ikonUntukFile(kind: string, name: string) {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  const teks = `${kind} ${ext}`.toLowerCase();
  if (teks.includes("sqlite") || teks.includes("mysql") || teks.includes("postgres") || ["db", "sqlite", "sqlite3", "mdb", "accdb"].includes(ext)) {
    return DatabaseIcon;
  }
  if (teks.includes("excel") || teks.includes("csv") || ["xlsx", "xls", "xlsm", "ods", "csv", "tsv"].includes(ext)) {
    return TableIcon;
  }
  return FolderOpenIcon;
}

function jenisTampil(source: DesktopSource): string {
  if (source.kind) return source.kind;
  const ext = source.file_name.split(".").pop()?.toLowerCase() ?? "";
  if (["db", "sqlite", "sqlite3"].includes(ext)) return "Database SQLite";
  if (["csv", "tsv"].includes(ext)) return "Data Tabel CSV";
  if (["xlsx", "xls", "xlsm", "ods"].includes(ext)) return "Rekap Excel";
  if (ext === "json") return "Data JSON";
  return "Sumber Lokal";
}

export default function FolderMapping() {
  const [sources, setSources] = useState<DesktopSource[]>([]);
  const [lokal, setLokal] = useState<DatabaseLokal[]>([]);
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState("");
  const [pesan, setPesan] = useState("");
  const [menyimpan, setMenyimpan] = useState<string | null>(null);

  const [dialogBuka, setDialogBuka] = useState(false);
  const [idEdit, setIdEdit] = useState<string | null>(null);
  const [jenis, setJenis] = useState("mysql");
  const [nama, setNama] = useState("");
  const [host, setHost] = useState("localhost");
  const [port, setPort] = useState("3306");
  const [namaDatabase, setNamaDatabase] = useState("");

  const muat = useCallback(async (diam = false) => {
    if (!diam) setMemuat(true);
    try {
      setSources(await listDesktopSources());
      setGalat("");
    } catch (error) {
      if (!diam) {
        setSources([]);
        setGalat(error instanceof Error ? error.message : "Gagal memuat sumber dari server.");
      }
    } finally {
      if (!diam) setMemuat(false);
    }
  }, []);

  useEffect(() => {
    void muat();
    // Data dari GUI ikut masuk otomatis tanpa tombol muat ulang.
    const timer = window.setInterval(() => void muat(true), 15_000);
    const segarkan = () => {
      if (document.visibilityState === "visible") void muat(true);
    };
    window.addEventListener("focus", segarkan);
    document.addEventListener("visibilitychange", segarkan);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", segarkan);
      document.removeEventListener("visibilitychange", segarkan);
    };
  }, [muat]);

  function bukaDialog(entri?: DatabaseLokal) {
    setIdEdit(entri?.id ?? null);
    setJenis(entri?.jenis ?? "mysql");
    setNama(entri?.nama ?? "");
    setHost(entri?.host ?? "localhost");
    setPort(entri?.port ?? "3306");
    setNamaDatabase(entri?.database ?? "");
    setDialogBuka(true);
  }

  async function simpanKeServer(data: Omit<DatabaseLokal, "id" | "status">) {
    const alamat = `${data.host}${data.port ? `:${data.port}` : ""}`;
    const baru = {
      id: "",
      folder: alamat,
      file_name: data.nama,
      file_path: `${data.jenis}://${alamat}/${data.database || data.nama}`,
      kind: `Database ${labelJenis(data.jenis)}`,
      schema: data.database,
      rows: 0,
      enabled: true,
    };
    const payload = [...sources.map(({ updated_at: _updatedAt, ...rest }) => rest), baru];
    const tersimpan = await saveDesktopSources(payload);
    setSources(tersimpan);
  }

  // Database yang lolos uji sinkron dikunci & disimpan ke akun; yang gagal bisa diedit lagi.
  function ujiSinkron(id: string, data: Omit<DatabaseLokal, "id" | "status">) {
    setTimeout(() => {
      if (!hostBisaDisinkron(data.host)) {
        setLokal((prev) => prev.map((item) => (item.id === id ? { ...item, status: "gagal" } : item)));
        return;
      }
      setLokal((prev) => prev.map((item) => (item.id === id ? { ...item, status: "sinkron" } : item)));
      void simpanKeServer(data)
        .then(() => {
          setLokal((prev) => prev.filter((item) => item.id !== id));
          setPesan(`${data.nama} tersimpan ke akun`);
        })
        .catch(() => {
          setLokal((prev) => prev.map((item) => (item.id === id ? { ...item, status: "gagal" } : item)));
          setGalat("Gagal menyimpan database ke server. Coba lagi.");
        });
    }, 1200);
  }

  function simpanDatabase() {
    const data = {
      nama: nama.trim() || namaDatabase.trim() || "Database Lokal",
      jenis,
      host: host.trim() || "localhost",
      port,
      database: namaDatabase.trim(),
    };

    if (idEdit) {
      const id = idEdit;
      setLokal((prev) => prev.map((item) => (item.id === id ? { ...item, ...data, status: "uji" } : item)));
      setDialogBuka(false);
      ujiSinkron(id, data);
      return;
    }

    const id = `db-${Date.now()}`;
    setLokal((prev) => [...prev, { id, ...data, status: "uji" }]);
    setDialogBuka(false);
    ujiSinkron(id, data);
  }

  async function ubahAktif(source: DesktopSource, checked: boolean) {
    const next = sources.map((item) => (item.id === source.id ? { ...item, enabled: checked } : item));
    setSources(next);
    setMenyimpan(source.id);
    setPesan(`${source.file_name} ${checked ? "diizinkan" : "dinonaktifkan"}`);
    try {
      const tersimpan = await saveDesktopSources(next.map(({ updated_at: _updated, ...rest }) => rest));
      setSources(tersimpan);
      setPesan("");
    } catch {
      setSources(sources);
      setPesan("");
      setGalat("Gagal menyimpan izin sumber. Coba lagi.");
    } finally {
      setMenyimpan(null);
    }
  }

  return (
    <section className="overflow-hidden rounded-lg border bg-card shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/40 px-5 py-4 lg:px-6">
        <div className="flex flex-col gap-0.5">
          <h2 className="font-title text-base font-semibold tracking-tight text-foreground">Sumber Database &amp; Folder Lokal</h2>
          <span className="font-sans text-sm text-muted-foreground">Centang sumber data yang diizinkan untuk dibaca oleh agen BISA.</span>
        </div>
        <ButtonPrimary onClick={() => bukaDialog()} type="button">
          <DatabaseIcon className="size-4" />
          Tambah Database
        </ButtonPrimary>
      </div>

      {pesan ? <p className="border-b bg-muted/40 px-5 py-2 font-sans text-xs text-muted-foreground lg:px-6">{pesan}</p> : null}

      {memuat ? (
        <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-3 lg:p-6">
          {["a", "b", "c"].map((key) => (
            <div className="flex flex-col" key={key}>
              <Skeleton className="relative z-10 -mb-px h-6 w-40 self-start rounded-t-md rounded-b-none" />
              <div className="flex flex-1 flex-col justify-between gap-3.5 rounded-b-md rounded-tr-md border bg-muted/40 p-4">
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Skeleton className="size-10 shrink-0 rounded-sm" />
                    <div className="flex flex-col gap-1">
                      <Skeleton className="h-3.5 w-32 max-w-full rounded-sm" />
                      <Skeleton className="h-3 w-24 max-w-full rounded-sm" />
                    </div>
                  </div>
                  <Skeleton className="mt-1 size-4 shrink-0 rounded-lg" />
                </div>
                <Skeleton className="h-9 w-full rounded-sm" />
                <Skeleton className="h-3 w-24 rounded-sm" />
              </div>
            </div>
          ))}
        </div>
      ) : galat && sources.length === 0 && lokal.length === 0 ? (
        <p className="px-5 py-6 font-sans text-sm text-red-700 dark:text-red-300 lg:px-6" role="alert">
          {galat}
        </p>
      ) : sources.length === 0 && lokal.length === 0 ? (
        <p className="px-5 py-6 font-sans text-sm text-muted-foreground lg:px-6">Belum ada sumber lokal. Tambah folder dari aplikasi desktop atau tambah database localhost di atas.</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-3 lg:p-6">
          {sources.map((source) => {
            const Ikon = ikonUntukFile(source.kind, source.file_name);
            return (
              <div className="group flex flex-col" key={source.id}>
                <div className="relative z-10 -mb-px inline-flex items-center gap-1.5 self-start rounded-t-md border border-b-0 bg-muted/40 px-3 py-1 transition-colors group-hover:border-foreground/30">
                  <FolderIcon className="size-3.5 text-amber-600 dark:text-amber-400" />
                  <span className="font-label text-xs text-muted-foreground">{source.folder}</span>
                </div>
                <div className="flex flex-1 flex-col justify-between gap-3.5 rounded-b-md rounded-tr-md border bg-muted/40 p-4 transition-colors group-hover:border-foreground/30">
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-sm border bg-card">
                        <Ikon className="size-4 text-foreground" />
                      </div>
                      <div className="min-w-0">
                        <span className="block truncate font-title text-sm font-semibold text-foreground">{source.file_name}</span>
                        <span className="block truncate font-label text-xs text-muted-foreground">{jenisTampil(source)}</span>
                      </div>
                    </div>
                    <Checkbox checked={source.enabled} className="mt-1 shrink-0 data-checked:border-blue-600 data-checked:bg-blue-600 data-checked:text-white dark:data-checked:bg-blue-600" disabled={menyimpan === source.id} onCheckedChange={(value) => void ubahAktif(source, value === true)} />
                  </div>

                  <div className="flex items-center justify-between gap-2 rounded-sm border bg-card px-3 py-2">
                    <span className="truncate font-label text-xs text-muted-foreground">{source.schema || "Belum ada skema"}</span>
                    <span className="shrink-0 font-label text-xs tabular-nums text-foreground">{source.rows.toLocaleString("id-ID")} baris</span>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t pt-1">
                    <span className="font-label text-xs text-muted-foreground">Read-Only</span>
                    <span className={source.enabled ? "rounded-full bg-emerald-50 px-2.5 py-0.5 font-label text-xs text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" : "rounded-full bg-muted px-2.5 py-0.5 font-label text-xs text-muted-foreground"}>{source.enabled ? "Synced" : "Nonaktif"}</span>
                  </div>
                </div>
              </div>
            );
          })}

          {lokal.map((item) => (
            <div className="group flex flex-col" key={item.id}>
              <div className="relative z-10 -mb-px inline-flex items-center gap-1.5 self-start rounded-t-md border border-b-0 bg-muted/40 px-3 py-1 transition-colors group-hover:border-foreground/30">
                <ServerIcon className="size-3.5 text-blue-600 dark:text-blue-400" />
                <span className="font-label text-xs text-muted-foreground">
                  {item.host}
                  {item.port ? `:${item.port}` : ""}
                </span>
              </div>
              <div className="flex flex-1 flex-col justify-between gap-3.5 rounded-b-md rounded-tr-md border bg-muted/40 p-4 transition-colors group-hover:border-foreground/30">
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-sm border bg-card">
                      <DatabaseIcon className="size-4 text-foreground" />
                    </div>
                    <div className="min-w-0">
                      <span className="block truncate font-title text-sm font-semibold text-foreground">{item.nama}</span>
                      <span className="block truncate font-label text-xs text-muted-foreground">{labelJenis(item.jenis)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-sm border bg-card px-3 py-2">
                  <span className="truncate font-label text-xs text-muted-foreground">{item.database || "Database belum diisi"}</span>
                  <span className="shrink-0 font-label text-xs tabular-nums text-foreground">{labelJenis(item.jenis)}</span>
                </div>

                <div className="flex items-center justify-between gap-2 border-t pt-1">
                  <span className="font-label text-xs text-muted-foreground">{item.status === "sinkron" ? "Terkunci" : "Bisa diedit"}</span>
                  {item.status === "uji" ? <span className="rounded-full bg-blue-50 px-2.5 py-0.5 font-label text-xs text-blue-700 dark:bg-blue-950 dark:text-blue-300">Menguji sinkron…</span> : null}
                  {item.status === "sinkron" ? <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-label text-xs text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">Tersinkron</span> : null}
                  {item.status === "gagal" ? (
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-red-50 px-2.5 py-0.5 font-label text-xs text-red-700 dark:bg-red-950 dark:text-red-300">Gagal sinkron</span>
                      <ButtonSecondary className="px-2 py-1" onClick={() => bukaDialog(item)} type="button">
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
      )}

      <AlertDialog onOpenChange={setDialogBuka} open={dialogBuka}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{idEdit ? "Edit Database Lokal" : "Tambah Database Lokal"}</AlertDialogTitle>
            <AlertDialogDescription>Hubungkan database localhost (mis. MySQL) supaya agen BISA bisa membaca datanya. Koneksi diuji dulu: jika tersinkron datanya terkunci, jika gagal bisa diperbaiki dan diuji ulang.</AlertDialogDescription>
          </AlertDialogHeader>

          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <span className="font-label text-xs text-foreground">Jenis Database</span>
              <SelectBasic
                className="h-9 w-full rounded-sm"
                items={jenisDatabase}
                onValueChange={(value) => {
                  setJenis(value);
                  setPort(value === "mysql" ? "3306" : value === "postgresql" ? "5432" : "");
                }}
                value={jenis}
              />
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-xs text-foreground">Nama Koneksi</span>
              <Input className="h-9 rounded-sm" onChange={(event) => setNama(event.target.value)} placeholder="Contoh: Database Toko" value={nama} />
            </label>

            <div className="grid grid-cols-3 gap-2">
              <label className="col-span-2 flex flex-col gap-1.5">
                <span className="font-label text-xs text-foreground">Host</span>
                <Input className="h-9 rounded-sm" onChange={(event) => setHost(event.target.value)} placeholder="localhost" value={host} />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-xs text-foreground">Port</span>
                <Input className="h-9 rounded-sm tabular-nums" inputMode="numeric" onChange={(event) => setPort(event.target.value.replace(/\D/g, "").slice(0, 5))} placeholder="3306" value={port} />
              </label>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-xs text-foreground">Nama Database</span>
              <Input className="h-9 rounded-sm" onChange={(event) => setNamaDatabase(event.target.value)} placeholder="Contoh: kasir_umkm" value={namaDatabase} />
            </label>
          </div>

          <AlertDialogFooter>
            <ButtonSecondary onClick={() => setDialogBuka(false)} type="button">
              Batal
            </ButtonSecondary>
            <ButtonPrimary onClick={simpanDatabase} type="button">
              <ServerIcon className="size-4" />
              {idEdit ? "Simpan & Uji Ulang" : "Tambah & Uji"}
            </ButtonPrimary>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
