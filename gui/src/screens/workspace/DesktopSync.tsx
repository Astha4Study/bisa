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
  type DesktopSourceItem,
  getToken,
  isTauriRuntime,
  syncDesktopSourcesRequest,
} from '@/lib/api';
import {
  dorongLogBaruKeServer,
  dorongSumberKeServer,
  type SavedSourceRow,
  type SyncLogRowData,
} from '@/lib/desktop-sync-bridge';
import {
  gabungLog,
  gabungSumber,
  tarikLogDesktopServer,
  tarikSumberDesktopServer,
} from '@/lib/desktop-sync-merge';
import { useNamaPerangkat } from '@/lib/perangkat';
import { permissionsFor, type PeranAktif } from '@/lib/rbac';

function jenisFile(name: string): string {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'db' || ext === 'sqlite' || ext === 'sqlite3') return 'Database SQLite';
  if (ext === 'csv' || ext === 'tsv') return 'Data Tabel CSV';
  if (ext === 'xlsx' || ext === 'xls' || ext === 'xlsm' || ext === 'ods') return 'Rekap Excel';
  if (ext === 'json') return 'Data JSON';
  return 'Sumber Lokal';
}

function jenisSumberTampil(r: { file_name: string; kind?: string }): string {
  const kind = r.kind?.trim();
  return kind && kind !== 'Sumber Lokal' ? kind : jenisFile(r.file_name);
}

function mapSaved(rows: SavedSourceRow[]): SumberLokal[] {
  return rows.map((r) => {
    const ext = r.file_name.split('.').pop()?.toLowerCase() ?? '';
    const jumlah = typeof r.rows === 'number' ? r.rows : null;
    return {
      id: `${r.hanyaServer ? 'server' : 'db'}-${r.serverId ?? r.id}`,
      dbId: r.hanyaServer ? undefined : r.id,
      serverId: r.serverId,
      hanyaServer: r.hanyaServer,
      name: r.file_name,
      folder: r.folder,
      kind: jenisSumberTampil(r),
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
  if (/^\d{4}-\d{2}-\d{2}T/.test(nilai)) {
    const iso = new Date(nilai);
    if (!Number.isNaN(iso.getTime())) return iso;
  }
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

function mapLogRow(r: SyncLogRowData): LogSync {
  const dt = parseWaktuSql(r.created_at ?? '');
  return {
    id: r.serverId ? `#SERVER-${r.serverId.slice(0, 8)}` : `#SYNC-${r.id}`,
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

function bacaLogLokal(): SyncLogRowData[] {
  try {
    const raw = localStorage.getItem(LOG_KEY);
    return raw ? (JSON.parse(raw) as SyncLogRowData[]) : [];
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

function kunciLokasi(row: { file_path?: string; file_name?: string }): string {
  return (row.file_path || row.file_name || '')
    .trim()
    .replace(/\//g, '\\')
    .toLowerCase();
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
  const serverItemsRef = useRef<DesktopSourceItem[]>([]);
  const sumberLokalRef = useRef<SavedSourceRow[]>([]);
  const statusMsg =
    pesan ?? `Terakhir sinkron: ${formatWaktuSinkron(lastSyncAt, sekarang)}`;
  const sumberAktif = sumber.filter((s) => aktif[s.name] ?? true).length;
  const totalBaris = sumber
    .filter((s) => aktif[s.name] ?? true)
    .reduce((total, s) => total + (s.rows ?? 0), 0);
  const logsTampil = logs;

  function tampilkanSumberGabungan() {
    const digabung = gabungSumber(
      sumberLokalRef.current,
      serverItemsRef.current,
    );
    const mapped = mapSaved(digabung);
    setSumber(mapped);
    setAktif(
      Object.fromEntries(
        mapped.map((s, i) => [s.name, digabung[i]?.enabled ?? true]),
      ),
    );
    return digabung;
  }

  function terapkanSumberLokal(rows: SavedSourceRow[]) {
    sumberLokalRef.current = rows.filter((r) => !r.hanyaServer);
    const digabung = tampilkanSumberGabungan();
    sumberLokalRef.current = digabung.filter((r) => !r.hanyaServer);
    void dorongSumberKeServer(sumberLokalRef.current);
  }

  async function segarkanLogs() {
    let lokal: SyncLogRowData[] = [];
    let dariEngine = false;
    if (isTauriRuntime()) {
      try {
        const { invoke } = await import('@tauri-apps/api/core');
        const rows = await invoke<SyncLogRowData[]>('list_sync_logs');
        lokal = Array.isArray(rows) ? rows : [];
        dariEngine = true;
      } catch {
        // jatuh ke fallback lokal
      }
    }
    if (!dariEngine) lokal = bacaLogLokal();
    void dorongLogBaruKeServer(lokal);
    const serverLogs = getToken() ? await tarikLogDesktopServer() : [];
    const lokalTampil = dariEngine ? lokal : lokal.slice().reverse();
    setLogs(gabungLog(lokalTampil, serverLogs).map(mapLogRow));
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
        await invoke<SyncLogRowData[]>('sinkronkan_sumber');
        const rows = await invoke<SavedSourceRow[]>('list_saved_sources');
        terapkanSumberLokal(rows);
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
      for (const s of sumber.filter(
        (item) => !item.hanyaServer && (aktif[item.name] ?? true),
      )) {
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

  // Sinkron otomatis tiap 30 detik selama engine berjalan dan watcher aktif.
  useEffect(() => {
    if (!isTauriRuntime() || watcherPaused) return;
    let aktif = true;
    const jalan = async () => {
      try {
        const { invoke } = await import('@tauri-apps/api/core');
        await invoke<SyncLogRowData[]>('sinkronkan_sumber');
        if (!aktif) return;
        const rows = await invoke<SavedSourceRow[]>('list_saved_sources');
        if (!aktif) return;
        terapkanSumberLokal(Array.isArray(rows) ? rows : []);
        await segarkanLogs();
      } catch {
        // coba lagi di interval berikutnya
      }
    };
    const timer = setInterval(() => void jalan(), 30000);
    return () => {
      aktif = false;
      clearInterval(timer);
    };
  }, [watcherPaused]);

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
      let lokal: SavedSourceRow[] = [];
      let dariEngine = false;
      if (isTauriRuntime()) {
        try {
          const { invoke } = await import('@tauri-apps/api/core');
          const rows = await invoke<SavedSourceRow[]>('list_saved_sources');
          lokal = Array.isArray(rows) ? rows : [];
          dariEngine = true;
        } catch {
          // lanjut fallback localStorage
        }
      }
      if (!dariEngine) {
        try {
          const raw = localStorage.getItem(LOCAL_KEY);
          if (raw) {
            const parsed = JSON.parse(raw) as SavedSourceRow[];
            lokal = Array.isArray(parsed) ? parsed : [];
          }
        } catch {
          // abaikan data rusak
        }
      }

      const serverSources = getToken() ? await tarikSumberDesktopServer() : [];
      serverItemsRef.current = serverSources;
      sumberLokalRef.current = lokal;
      const digabung = tampilkanSumberGabungan();

      if (dariEngine) {
        const berubah = lokal.filter((row) => {
          const cocok = digabung.find(
            (item) =>
              !item.hanyaServer && kunciLokasi(item) === kunciLokasi(row),
          );
          return cocok && typeof cocok.enabled === 'boolean' && cocok.enabled !== row.enabled;
        });
        if (berubah.length > 0) {
          try {
            const { invoke } = await import('@tauri-apps/api/core');
            for (const row of berubah) {
              const cocok = digabung.find(
                (item) =>
                  !item.hanyaServer && kunciLokasi(item) === kunciLokasi(row),
              );
              if (cocok) {
                await invoke('set_source_enabled', {
                  id: row.id,
                  enabled: cocok.enabled,
                }).catch(() => undefined);
              }
            }
          } catch {
            // engine belum siap; status visual tetap mengikuti server
          }
        }
      }

      sumberLokalRef.current = digabung.filter((r) => !r.hanyaServer);
      void dorongSumberKeServer(sumberLokalRef.current);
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
        const rows = await invoke<SavedSourceRow[]>('add_saved_folder', {
          folder,
          files,
        });
        terapkanSumberLokal(rows);
        setPesan(`${files.length} file dari ${folder} ditambahkan ke engine`);
        await segarkanLogs();
        return;
      } catch (err) {
        setPesan(`Gagal menyimpan folder: ${String(err)}`);
        return;
      }
    }
    const sekarang = Date.now();
    const rows: SavedSourceRow[] = files.map((filePath, i) => ({
      id: sekarang + i,
      folder,
      file_name: filePath.split(/[\\/]/).pop() || filePath,
      file_path: filePath,
      enabled: true,
    }));
    let lokalBerikut: SavedSourceRow[] = rows;
    try {
      const prev = JSON.parse(
        localStorage.getItem(LOCAL_KEY) ?? '[]',
      ) as SavedSourceRow[];
      lokalBerikut = [...prev, ...rows];
      localStorage.setItem(LOCAL_KEY, JSON.stringify(lokalBerikut));
    } catch {
      // abaikan
    }
    terapkanSumberLokal(lokalBerikut);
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

  function buangSumberServer(item: SumberLokal) {
    const kunci = kunciLokasi({
      file_path: item.filePath,
      file_name: item.name,
    });
    serverItemsRef.current = serverItemsRef.current.filter((remote) => {
      if (item.serverId && remote.id === item.serverId) return false;
      return kunciLokasi(remote) !== kunci;
    });
  }

  async function hapusSumber(name: string) {
    const item = sumber.find((s) => s.name === name);
    if (!item) return;

    if (item.hanyaServer) {
      try {
        await deleteDesktopSourceRequest(
          item.serverId ?? item.filePath ?? item.name,
        );
        buangSumberServer(item);
        tampilkanSumberGabungan();
        setPesan(`${name} dihapus`);
      } catch (err) {
        setPesan(`Gagal menghapus sumber: ${String(err)}`);
      }
      return;
    }

    if (item.dbId != null && isTauriRuntime()) {
      try {
        const { invoke } = await import('@tauri-apps/api/core');
        const rows = await invoke<SavedSourceRow[]>('delete_saved_source', {
          id: item.dbId,
        });
        await deleteDesktopSourceRequest(
          item.serverId ?? item.filePath ?? String(item.dbId),
        ).catch(() => undefined);
        buangSumberServer(item);
        terapkanSumberLokal(rows);
        setPesan(`${name} dihapus dari engine`);
        await segarkanLogs();
        return;
      } catch (err) {
        setPesan(`Gagal menghapus sumber: ${String(err)}`);
        return;
      }
    }

    const kunci = kunciLokasi({
      file_path: item.filePath,
      file_name: item.name,
    });
    let sisaLokal: SavedSourceRow[] = sumberLokalRef.current.filter(
      (row) => kunciLokasi(row) !== kunci,
    );
    try {
      const prev = JSON.parse(
        localStorage.getItem(LOCAL_KEY) ?? '[]',
      ) as SavedSourceRow[];
      sisaLokal = prev.filter((r) => kunciLokasi(r) !== kunci);
      localStorage.setItem(LOCAL_KEY, JSON.stringify(sisaLokal));
    } catch {
      // abaikan
    }
    if (item.dbId != null || item.serverId) {
      await deleteDesktopSourceRequest(
        item.serverId ?? item.filePath ?? String(item.dbId),
      ).catch(() => undefined);
    }
    buangSumberServer(item);
    terapkanSumberLokal(sisaLokal);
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

  async function toggleSumber(name: string, checked: boolean) {
    setAktif((prev) => ({ ...prev, [name]: checked }));
    const item = sumber.find((s) => s.name === name);
    if (!item) return;

    const kunci = kunciLokasi({
      file_path: item.filePath,
      file_name: item.name,
    });
    serverItemsRef.current = serverItemsRef.current.map((remote) =>
      remote.id === item.serverId || kunciLokasi(remote) === kunci
        ? { ...remote, enabled: checked }
        : remote,
    );
    sumberLokalRef.current = sumberLokalRef.current.map((lokal) =>
      kunciLokasi(lokal) === kunci
        ? {
            ...lokal,
            enabled: checked,
            serverId: item.serverId ?? lokal.serverId,
          }
        : lokal,
    );

    const payload = {
      id:
        item.serverId ??
        (item.dbId != null ? String(item.dbId) : item.filePath ?? item.name),
      folder: item.folder,
      file_name: item.name,
      file_path: item.filePath ?? item.name,
      kind: item.kind,
      schema: item.schema,
      rows: item.rows ?? 0,
      enabled: checked,
    };

    if (item.hanyaServer) {
      if (!getToken()) return;
      try {
        await syncDesktopSourcesRequest([payload]);
      } catch (err) {
        serverItemsRef.current = serverItemsRef.current.map((remote) =>
          remote.id === item.serverId || kunciLokasi(remote) === kunci
            ? { ...remote, enabled: !checked }
            : remote,
        );
        setAktif((prev) => ({ ...prev, [name]: !checked }));
        setPesan(
          `Gagal memperbarui izin sumber: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
      return;
    }

    if (item.dbId != null || item.serverId) {
      if (getToken()) {
        void syncDesktopSourcesRequest([payload]).catch(() => undefined);
      }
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
          terhubung={infoLokal !== null}
          totalBaris={totalBaris}
          watcherJeda={watcherPaused}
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
