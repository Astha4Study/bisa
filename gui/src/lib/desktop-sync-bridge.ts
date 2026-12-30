import {
  getToken,
  isTauriRuntime,
  syncDesktopLogsRequest,
  syncDesktopSourcesRequest,
} from '@/lib/api';

/** One local source row as returned by the Tauri engine (SQLite). */
export interface SavedSourceRow {
  id: number;
  folder: string;
  file_name: string;
  file_path: string;
  enabled: boolean;
  schema?: string;
  rows?: number;
  kind?: string;
  serverId?: string;
  hanyaServer?: boolean;
}

/** One sync log row as returned by the Tauri engine (SQLite). */
export interface SyncLogRowData {
  id: number;
  source: string;
  folder: string;
  perubahan: string;
  detail: string;
  status: string;
  durasi_ms: number;
  ukuran_bytes: number;
  created_at?: string;
  serverId?: string;
  hanyaServer?: boolean;
}

const PUSHED_LOG_KEY = 'bisa.desktop.pushedLogIds';

function jenisFile(name: string): string {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'db' || ext === 'sqlite' || ext === 'sqlite3') {
    return 'Database SQLite';
  }
  if (ext === 'csv' || ext === 'tsv') return 'Data Tabel CSV';
  if (ext === 'xlsx' || ext === 'xls' || ext === 'xlsm' || ext === 'ods') {
    return 'Rekap Excel';
  }
  if (ext === 'json') return 'Data JSON';
  return 'Sumber Lokal';
}

function jenisSumber(row: { file_name: string; kind?: string }): string {
  const kind = row.kind?.trim();
  if (kind && kind !== 'Sumber Lokal') return kind;
  return jenisFile(row.file_name);
}

function bacaIdLogTerkirim(): Set<number> {
  try {
    const raw = localStorage.getItem(PUSHED_LOG_KEY);
    return new Set(raw ? (JSON.parse(raw) as number[]) : []);
  } catch {
    return new Set();
  }
}

function tandaiLogTerkirim(ids: number[]) {
  const next = Array.from(new Set([...bacaIdLogTerkirim(), ...ids]));
  try {
    localStorage.setItem(PUSHED_LOG_KEY, JSON.stringify(next.slice(-300)));
  } catch {
    // abaikan storage yang diblokir
  }
}

/**
 * Sends local source metadata (folder, file, schema, row count) to the
 * account's PostgreSQL via /api/v1/desktop/sources so the website can show it
 * even while the desktop app is closed.
 */
export async function dorongSumberKeServer(
  rows: SavedSourceRow[],
): Promise<void> {
  if (!getToken() || rows.length === 0) return;
  await syncDesktopSourcesRequest(
    rows.map((r) => ({
      id: r.serverId ?? (r.id != null ? String(r.id) : ''),
      folder: r.folder,
      file_name: r.file_name,
      file_path: r.file_path,
      kind: jenisSumber(r),
      schema: r.schema ?? '',
      rows: typeof r.rows === 'number' ? r.rows : 0,
      enabled: r.enabled ?? true,
    })),
  ).catch(() => undefined);
}

/**
 * Sends sync logs that have not been sent yet to /api/v1/desktop/logs.
 */
export async function dorongLogBaruKeServer(
  rows: SyncLogRowData[],
): Promise<void> {
  if (!getToken() || rows.length === 0) return;
  const sudah = bacaIdLogTerkirim();
  const baru = rows.filter((r) => !r.hanyaServer && !sudah.has(r.id));
  if (baru.length === 0) return;
  await syncDesktopLogsRequest(
    baru.map((r) => ({
      source: r.source,
      folder: r.folder,
      change: r.perubahan,
      detail: r.detail,
      status:
        r.status === 'Gagal' || r.status === 'Menunggu Gate'
          ? r.status
          : 'Berhasil',
      duration_ms: r.durasi_ms ?? 0,
      size_bytes: r.ukuran_bytes ?? 0,
    })),
  )
    .then(() => tandaiLogTerkirim(baru.map((r) => r.id)))
    .catch(() => undefined);
}

/**
 * Reads the local engine once (sources + logs) and pushes them to the server.
 * Called right after login so the website reflects the account's data without
 * the user having to open the Desktop Sync screen first.
 */
export async function sinkronkanDesktopKeServer(): Promise<void> {
  if (!getToken() || !isTauriRuntime()) return;
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    const sumber = await invoke<SavedSourceRow[]>('list_saved_sources');
    await dorongSumberKeServer(sumber);
    const logs = await invoke<SyncLogRowData[]>('list_sync_logs');
    await dorongLogBaruKeServer(logs);
  } catch {
    // engine lokal belum siap / izin belum ada; coba lagi saat layar dibuka
  }
}
