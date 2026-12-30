import { PauseCircleIcon, PlayCircleIcon, RefreshCwIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ButtonPrimary, ButtonSecondary } from '@/components/pixel-button';
import { EngineBridgeCard } from '@/components/desktop-sync/EngineBridgeCard';
import { EngineTelemetryStrip } from '@/components/desktop-sync/EngineTelemetryStrip';
import { FolderSourceGrid } from '@/components/desktop-sync/FolderSourceGrid';
import { SyncLogTable } from '@/components/desktop-sync/SyncLogTable';
import {
  ikonUntukFile,
  sumberAwal,
  type LogSync,
  type SumberLokal,
} from '@/components/desktop-sync/desktop-sync-data';
import {
  deleteDesktopSourceRequest,
  isTauriRuntime,
  syncDesktopSourcesRequest,
} from '@/lib/api';
import {
  dorongLogBaruKeServer,
  dorongSumberKeServer,
} from '@/lib/desktop-sync-bridge';
import { useNamaPerangkat } from '@/lib/perangkat';
import { permissionsFor, type PeranAktif } from '@/lib/rbac';

interface SavedSource {
  id: number;
  folder: string;
  file_name: string;
  file_path: string;
  enabled: boolean;
  schema?: string;
  rows?: number;
}

interface SyncLogRow {
  id: number;
  source: string;
  folder: string;
  perubahan: string;
  detail: string;
  status: string;
  durasi_ms: number;
  ukuran_bytes: number;
  created_at: string;
}

function jenisFile(name: string): string {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'db' || ext === 'sqlite' || ext === 'sqlite3') return 'Database SQLite';
  if (ext === 'csv' || ext === 'tsv') return 'Data Tabel CSV';
  if (ext === 'xlsx' || ext === 'xls' || ext === 'xlsm' || ext === 'ods') return 'Rekap Excel';
  if (ext === 'json') return 'Data JSON';
  return 'Sumber Lokal';
}

function mapSaved(rows: SavedSource[]): SumberLokal[] {
  return rows.map((r) => {
    const ext = r.file_name.split('.').pop()?.toLowerCase() ?? '';
    const jumlah = typeof r.rows === 'number' ? r.rows : null;
    return {
      id: `db-${r.id}`,
      dbId: r.id,
      name: r.file_name,
      folder: r.folder,
      kind: jenisFile(r.file_name),
      schema: r.schema || (ext ? `File .${ext}` : 'Watcher Aktif'),
      count:
        jumlah !== null
          ? `${jumlah.toLocaleString('id-ID')} baris`
          : 'Read-Only',
      rows: jumlah ?? 0,
      filePath: r.file_path,
      icon: ikonUntukFile(r.file_name),
      status: 'Synced',
    };
  });
}

const LOG_KEY = 'bisa.desktop.syncLogs';

function parseWaktuSql(nilai: string): Date {
  const [tanggal, jam] = nilai.split(' ');
  const [y, m, d] = (tanggal ?? '').split('-').map(Number);
  const [hh, mm, ss] = (jam ?? '00:00:00').split(':').map(Number);
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d, hh || 0, mm || 0, ss || 0);
}

function formatWaktuNow(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function formatUkuranLog(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function mapLogRow(r: SyncLogRow): LogSync {
  const dt = parseWaktuSql(r.created_at);
  return {
    id: `#SYNC-${r.id}`,
    waktu: `${dt.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`,
    tanggal: dt.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }),
    source: r.source,
    folder: r.folder,
    perubahan: r.perubahan,
    detail: r.detail,
    status:
      r.status === 'Gagal' || r.status === 'Menunggu Gate'
        ? r.status
        : 'Berhasil',
    durasi: `${r.durasi_ms} ms`,
    ukuran: formatUkuranLog(r.ukuran_bytes),
  };
}

function logDariSumber(sumber: SumberLokal[]): LogSync[] {
  return sumber.map((s, i) => ({
    id: `#SUMBER-${s.dbId ?? i + 1}`,
    waktu: 'Terkoneksi',
    tanggal: 'Aktif',
    source: s.name,
    folder: s.folder,
    perubahan: 'Sumber terhubung',
    detail: `${s.schema} • ${s.rows ?? 0} baris terbaca`,
    status: 'Berhasil',
    durasi: '-',
    ukuran: '-',
  }));
}

function bacaLogLokal(): SyncLogRow[] {
  try {
    const raw = localStorage.getItem(LOG_KEY);
    return raw ? (JSON.parse(raw) as SyncLogRow[]) : [];
  } catch {
    return [];
  }
}

function catatLogLokal(
  sumber: string,
  folder: string,
  perubahan: string,
  detail: string,
  status: string,
  durasiMs: number,
  ukuran: number,
) {
  try {
    const rows = bacaLogLokal();
    const id = rows.reduce((maks, r) => Math.max(maks, r.id), 0) + 1;
    rows.push({
      id,
      source: sumber,
      folder,
      perubahan,
      detail,
      status,
      durasi_ms: durasiMs,
      ukuran_bytes: ukuran,
      created_at: formatWaktuNow(),
    });
    localStorage.setItem(LOG_KEY, JSON.stringify(rows.slice(-100)));
  } catch {
    // abaikan storage yang diblokir
  }
}

const LOCAL_KEY = 'bisa.local.sources';
const LAST_SYNC_KEY = 'bisa.desktop.lastSync';

function bacaWaktuSinkron(): number | null {
  try {
    const raw = localStorage.getItem(LAST_SYNC_KEY);
    if (!raw) return null;
    const nilai = Number(raw);
    return Number.isFinite(nilai) && nilai > 0 ? nilai : null;
  } catch {
    return null;
  }
}

function formatWaktuSinkron(waktu: number | null, sekarang: number): string {
  if (!waktu) return 'Belum pernah sinkron';
  const detik = Math.max(0, Math.floor((sekarang - waktu) / 1000));
  if (detik < 10) return 'Baru saja';
  if (detik < 60) return `${detik} detik lalu`;
  const menit = Math.floor(detik / 60);
  if (menit < 60) return `${menit} menit lalu`;
  const jam = Math.floor(menit / 60);
  if (jam < 24) return `${jam} jam lalu`;
  return new Date(waktu).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function DesktopSync({ role }: { role: PeranAktif }) {
  const izin = permissionsFor(role);
  const namaPerangkat = useNamaPerangkat();
  const [sumber, setSumber] = useState<SumberLokal[]>(sumberAwal);
  const [aktif, setAktif] = useState<Record<string, boolean>>(
    Object.fromEntries(sumberAwal.map((s) => [s.name, true])),
  );
  const [pesan, setPesan] = useState<string | null>(null);
  const [lastSyncAt, setLastSyncAt] = useState<number | null>(() =>
    bacaWaktuSinkron(),
  );
  const [sekarang, setSekarang] = useState(() => Date.now());
  const [infoLokal, setInfoLokal] = useState<{
    pid: number;
    port: number;
  } | null>(null);
  const [latensi, setLatensi] = useState<number | null>(null);
  const [watcherPaused, setWatcherPaused] = useState(false);
  const [filter, setFilter] = useState('all');
  const [logs, setLogs] = useState<LogSync[]>([]);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const statusMsg =
    pesan ?? `Terakhir sinkron: ${formatWaktuSinkron(lastSyncAt, sekarang)}`;
  const sumberAktif = sumber.filter((s) => aktif[s.name] ?? true).length;
  const totalBaris = sumber
    .filter((s) => aktif[s.name] ?? true)
    .reduce((total, s) => total + (s.rows ?? 0), 0);
  const logsTampil = [
    ...logs,
    ...logDariSumber(
      sumber.filter((s) => !logs.some((l) => l.source === s.name)),
    ),
  ];

  function terapkanSumber(rows: SavedSource[]) {
    const mapped = mapSaved(rows);
    setSumber(mapped);
    setAktif(
      Object.fromEntries(mapped.map((s, i) => [s.name, rows[i]?.enabled ?? true])),
    );
    void dorongSumberKeServer(rows);
  }

  async function segarkanLogs() {
    if (isTauriRuntime()) {
      try {
        const { invoke } = await import('@tauri-apps/api/core');
        const rows = await invoke<SyncLogRow[]>('list_sync_logs');
        setLogs(rows.map(mapLogRow));
        void dorongLogBaruKeServer(rows);
        return;
      } catch {
        // jatuh ke fallback lokal
      }
    }
    const lokal = bacaLogLokal();
    setLogs(lokal.slice().reverse().map(mapLogRow));
    void dorongLogBaruKeServer(lokal);
  }

  async function sinkronkanSekarang() {
    setPesan(`Menyinkronkan ${sumber.length} folder lokal...`);
    if (timerRef.current) clearTimeout(timerRef.current);
    const mulai = performance.now();
    const tandaiSelesai = () => {
      const waktu = Date.now();
      try {
        localStorage.setItem(LAST_SYNC_KEY, String(waktu));
      } catch {
        // abaikan storage yang diblokir
      }
      setLastSyncAt(waktu);
      setSekarang(waktu);
    };
    if (isTauriRuntime()) {
      try {
        const { invoke } = await import('@tauri-apps/api/core');
        await invoke<SyncLogRow[]>('sinkronkan_sumber');
        const rows = await invoke<SavedSource[]>('list_saved_sources');
        terapkanSumber(rows);
        tandaiSelesai();
        setPesan(null);
        await segarkanLogs();
      } catch (err) {
        setPesan(`Gagal sinkron: ${String(err)}`);
      }
      return;
    }
    timerRef.current = setTimeout(() => {
      const durasi = Math.max(1, Math.round(performance.now() - mulai));
      for (const s of sumber.filter((item) => aktif[item.name] ?? true)) {
        catatLogLokal(
          s.name,
          s.folder,
          'Sinkronisasi manual',
          `${s.schema} • ${s.rows ?? 0} baris terbaca`,
          'Berhasil',
          durasi,
          0,
        );
      }
      tandaiSelesai();
      setPesan(null);
      void segarkanLogs();
    }, 450);
  }

  function toggleWatcher() {
    const next = !watcherPaused;
    setWatcherPaused(next);
    setPesan(
      next
        ? 'Watcher dijeda sementara'
        : 'Watcher aktif • Memantau perubahan lokal',
    );
  }

  useEffect(() => {
    const timer = setInterval(() => setSekarang(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!isTauriRuntime()) return;
    let aktifUkur = true;
    async function ukurEngine() {
      try {
        const { invoke } = await import('@tauri-apps/api/core');
        const mulai = performance.now();
        const info = await invoke<{ pid: number; port: number }>(
          'get_local_engine_info',
        );
        if (!aktifUkur) return;
        setInfoLokal(info);
        setLatensi(Math.max(1, Math.round(performance.now() - mulai)));
      } catch {
        // pertahankan nilai terakhir bila command gagal
      }
    }
    void ukurEngine();
    const timer = setInterval(() => void ukurEngine(), 5000);
    return () => {
      aktifUkur = false;
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    async function muat() {
      if (isTauriRuntime()) {
        try {
          const { invoke } = await import('@tauri-apps/api/core');
          const rows = await invoke<SavedSource[]>('list_saved_sources');
          terapkanSumber(rows);
          return;
        } catch {
          // lanjut fallback localStorage
        }
      }
      try {
        const raw = localStorage.getItem(LOCAL_KEY);
        if (raw) {
          terapkanSumber(JSON.parse(raw) as SavedSource[]);
        }
      } catch {
        // abaikan data rusak
      }
    }
    void muat();
    void segarkanLogs();
  }, []);

  async function tambahFolder(folder: string, _name: string, files: string[] = []) {
    if (files.length === 0) {
      setPesan(`Folder ${folder} tidak berisi file`);
      return;
    }
    if (isTauriRuntime()) {
      try {
        const { invoke } = await import('@tauri-apps/api/core');
        const rows = await invoke<SavedSource[]>('add_saved_folder', { folder, files });
        const mapped = mapSaved(rows);
        void dorongSumberKeServer(rows);
        setSumber(mapped);
        setAktif((prev) => {
          const next = { ...prev };
          for (const item of mapped) if (!(item.name in next)) next[item.name] = true;
          return next;
        });
        setPesan(`${files.length} file dari ${folder} ditambahkan ke engine`);
        await segarkanLogs();
        return;
      } catch (err) {
        setPesan(`Gagal menyimpan folder: ${String(err)}`);
        return;
      }
    }
    const sekarang = Date.now();
    const rows: SavedSource[] = files.map((filePath, i) => ({
      id: sekarang + i,
      folder,
      file_name: filePath.split(/[\\/]/).pop() || filePath,
      file_path: filePath,
      enabled: true,
    }));
    try {
      const prev = JSON.parse(localStorage.getItem(LOCAL_KEY) ?? '[]') as SavedSource[];
      localStorage.setItem(LOCAL_KEY, JSON.stringify([...prev, ...rows]));
    } catch {
      // abaikan
    }
    const mapped = mapSaved(rows);
    void dorongSumberKeServer(rows);
    setSumber((prev) => [...prev, ...mapped]);
    setAktif((prev) => {
      const next = { ...prev };
      for (const item of mapped) next[item.name] = true;
      return next;
    });
    for (const r of rows) {
      catatLogLokal(
        r.file_name,
        r.folder,
        'Sumber ditambahkan',
        `${jenisFile(r.file_name)} terdaftar`,
        'Berhasil',
        0,
        0,
      );
    }
    setPesan(`${files.length} file dari ${folder} ditambahkan ke engine`);
    await segarkanLogs();
  }

  async function hapusSumber(name: string) {
    const item = sumber.find((s) => s.name === name);
    if (!item) return;
    if (item.dbId != null && isTauriRuntime()) {
      try {
        const { invoke } = await import('@tauri-apps/api/core');
        const rows = await invoke<SavedSource[]>('delete_saved_source', { id: item.dbId });
        void deleteDesktopSourceRequest(item.filePath ?? String(item.dbId)).catch(
          () => undefined,
        );
        setSumber(mapSaved(rows));
        setAktif((prev) => {
          const next = { ...prev };
          delete next[name];
          return next;
        });
        setPesan(`${name} dihapus dari engine`);
        await segarkanLogs();
        return;
      } catch (err) {
        setPesan(`Gagal menghapus sumber: ${String(err)}`);
        return;
      }
    }
    try {
      const prev = JSON.parse(localStorage.getItem(LOCAL_KEY) ?? '[]') as SavedSource[];
      localStorage.setItem(LOCAL_KEY, JSON.stringify(prev.filter((r) => r.id !== item.dbId)));
    } catch {
      // abaikan
    }
    setSumber((prev) => prev.filter((s) => s.name !== name));
    setAktif((prev) => {
      const next = { ...prev };
      delete next[name];
      return next;
    });
    if (item.dbId != null) {
      void deleteDesktopSourceRequest(item.filePath ?? String(item.dbId)).catch(
        () => undefined,
      );
    }
    catatLogLokal(
      item.name,
      item.folder,
      'Sumber dihapus',
      'Tidak lagi dibaca engine',
      'Berhasil',
      0,
      0,
    );
    setPesan(`${name} dihapus dari engine`);
    await segarkanLogs();
  }

  function toggleSumber(name: string, checked: boolean) {
    setAktif((prev) => ({ ...prev, [name]: checked }));
    const item = sumber.find((s) => s.name === name);
    if (!item) return;
    if (item.dbId != null) {
      void syncDesktopSourcesRequest([
        {
          id: String(item.dbId),
          folder: item.folder,
          file_name: item.name,
          file_path: item.filePath ?? item.name,
          kind: item.kind,
          schema: item.schema,
          rows: item.rows ?? 0,
          enabled: checked,
        },
      ]).catch(() => undefined);
    }
    if (item.dbId != null && isTauriRuntime()) {
      void import('@tauri-apps/api/core')
        .then(({ invoke }) =>
          invoke('set_source_enabled', { id: item.dbId, enabled: checked }),
        )
        .then(() => segarkanLogs())
        .catch(() => undefined);
      return;
    }
    catatLogLokal(
      item.name,
      item.folder,
      checked ? 'Sumber diaktifkan' : 'Sumber dinonaktifkan',
      'Izin baca lokal diperbarui',
      'Berhasil',
      0,
      0,
    );
    void segarkanLogs();
  }

  return (
    <div className="flex min-h-full w-full flex-col">
      <header className="sticky top-0 z-30 border-b bg-card">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex flex-col gap-0.5">
            <h1 className="font-title text-xl font-semibold tracking-tight text-foreground">
              Pengelola Folder &amp; Engine Lokal
            </h1>
            <span className="font-sans text-sm text-muted-foreground">
              Tambah dan pantau folder database POS lokal yang dikirim aman ke
              workspace BISA
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <ButtonSecondary
              className="px-4 py-2"
              onClick={toggleWatcher}
              type="button"
            >
              {watcherPaused ? (
                <PlayCircleIcon className="size-4 text-emerald-600" />
              ) : (
                <PauseCircleIcon className="size-4 text-amber-600" />
              )}
              <span className="font-label text-xs whitespace-nowrap">
                {watcherPaused ? 'Lanjutkan Watcher' : 'Jeda Watcher'}
              </span>
            </ButtonSecondary>
            <ButtonPrimary
              className="px-4 py-2"
              onClick={sinkronkanSekarang}
              type="button"
            >
              <RefreshCwIcon className="size-4" />
              <span className="font-label text-xs whitespace-nowrap">
                Sinkronkan Sekarang
              </span>
            </ButtonPrimary>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-5 px-4 py-4 sm:px-6 sm:py-6">
        <div id="status-bridge">
          <EngineBridgeCard
            folderCount={sumber.length}
            latensi={latensi}
            namaPerangkat={namaPerangkat}
            pid={infoLokal?.pid ?? null}
            portLokal={infoLokal?.port ?? null}
            statusMsg={statusMsg}
          />
        </div>

        <EngineTelemetryStrip
          sumberAktif={sumberAktif}
          totalBaris={totalBaris}
        />

        <div id="sumber-folder">
          <FolderSourceGrid
            aktif={aktif}
            canManage={izin.canManageLocalSources}
            onAdd={tambahFolder}
            onDelete={(name) => void hapusSumber(name)}
            onToggle={toggleSumber}
            sumber={sumber}
          />
        </div>

        <div id="log-engine">
          <SyncLogTable
            filter={filter}
            logs={logsTampil}
            onFilterChange={setFilter}
          />
        </div>
      </main>
    </div>
  );
}
