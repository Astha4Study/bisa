import {
  type DesktopLogItem,
  type DesktopSourceItem,
  getToken,
  listDesktopLogsRequest,
  listDesktopSourcesRequest,
} from '@/lib/api';
import type { SavedSourceRow, SyncLogRowData } from '@/lib/desktop-sync-bridge';

export async function tarikSumberDesktopServer(): Promise<DesktopSourceItem[]> {
  if (!getToken()) return [];
  try {
    const data = await listDesktopSourcesRequest();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export async function tarikLogDesktopServer(): Promise<DesktopLogItem[]> {
  if (!getToken()) return [];
  try {
    const data = await listDesktopLogsRequest();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function kunciPath(value: string | undefined): string {
  return (value ?? '').trim().replace(/\//g, '\\').toLowerCase();
}

function kunciSumber(row: { file_path?: string; file_name: string }): string {
  return kunciPath(row.file_path || row.file_name);
}

function normalStatus(
  status: string,
): 'Berhasil' | 'Menunggu Gate' | 'Gagal' {
  if (status === 'Gagal' || status === 'Menunggu Gate') return status;
  return 'Berhasil';
}

function kunciLog(row: SyncLogRowData): string {
  return [
    (row.source ?? '').trim().toLowerCase(),
    kunciPath(row.folder),
    (row.perubahan ?? '').trim().toLowerCase(),
    (row.detail ?? '').trim().toLowerCase(),
    normalStatus(row.status),
    Math.max(0, Number(row.durasi_ms) || 0),
    Math.max(0, Number(row.ukuran_bytes) || 0),
  ].join('|');
}

/**
 * Menggabungkan sumber lokal (engine Tauri/localStorage) dengan sumber dari
 * server. Sumber lokal tetap menjadi sumber utama untuk path file; status
 * enabled dari server dipakai agar perubahan izin di web tercermin di desktop.
 * Sumber yang hanya ada di server (misalnya database yang ditambahkan di web)
 * ikut ditampilkan sebagai sumber jarak jauh.
 */
export function gabungSumber(
  lokal: SavedSourceRow[],
  server: DesktopSourceItem[],
): SavedSourceRow[] {
  const serverByPath = new Map<string, DesktopSourceItem>();
  for (const item of server) {
    const key = kunciSumber(item);
    if (key && !serverByPath.has(key)) serverByPath.set(key, item);
  }

  const terpakai = new Set<string>();
  const hasil: SavedSourceRow[] = lokal.map((row) => {
    const key = kunciSumber(row);
    const remote = key ? serverByPath.get(key) : undefined;
    if (!remote) return row;
    terpakai.add(key);
    return {
      ...row,
      folder: row.folder || remote.folder,
      file_name: row.file_name || remote.file_name,
      file_path: row.file_path || remote.file_path,
      enabled:
        typeof remote.enabled === 'boolean' ? remote.enabled : row.enabled,
      schema: row.schema || remote.schema || undefined,
      rows:
        typeof row.rows === 'number' && row.rows > 0
          ? row.rows
          : remote.rows || row.rows,
      kind: row.kind || remote.kind || undefined,
      serverId: remote.id,
    };
  });

  let urutan = 0;
  for (const remote of server) {
    const key = kunciSumber(remote);
    if (!key || terpakai.has(key)) continue;
    terpakai.add(key);
    urutan += 1;
    hasil.push({
      id: -urutan,
      folder: remote.folder,
      file_name: remote.file_name,
      file_path: remote.file_path || remote.file_name,
      enabled: typeof remote.enabled === 'boolean' ? remote.enabled : true,
      schema: remote.schema || undefined,
      rows: remote.rows,
      kind: remote.kind || undefined,
      serverId: remote.id,
      hanyaServer: true,
    });
  }

  return hasil;
}

/**
 * Menggabungkan log sinkronisasi server dengan log lokal dan membuang baris
 * yang isinya sama agar log yang sudah didorong dari desktop tidak tampil dua
 * kali.
 */
export function gabungLog(
  lokal: SyncLogRowData[],
  server: DesktopLogItem[],
): SyncLogRowData[] {
  const serverRows: SyncLogRowData[] = server.map((item, index) => ({
    id: -(index + 1),
    source: item.source,
    folder: item.folder,
    perubahan: item.change,
    detail: item.detail,
    status: normalStatus(item.status),
    durasi_ms: item.duration_ms ?? 0,
    ukuran_bytes: item.size_bytes ?? 0,
    created_at: item.created_at,
    serverId: item.id,
    hanyaServer: true,
  }));

  const kunciServer = new Set(serverRows.map(kunciLog));
  const lokalUnik = lokal.filter((row) => !kunciServer.has(kunciLog(row)));

  return [...serverRows, ...lokalUnik];
}
