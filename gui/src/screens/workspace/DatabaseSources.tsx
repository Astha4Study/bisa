import { useEffect, useMemo, useState } from 'react';
import { ButtonSecondary } from '@/components/pixel-button';
import { Badge } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { ikonUntukFile } from '@/components/desktop-sync/desktop-sync-data';
import { getToken, isTauriRuntime } from '@/lib/api';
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
import type { Screen } from '@/lib/nav';
import { permissionsFor, type PeranAktif } from '@/lib/rbac';

const LOCAL_SOURCES_KEY = 'bisa.local.sources';
const LOCAL_LOGS_KEY = 'bisa.desktop.syncLogs';

function jenisFile(name: string): string {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'db' || ext === 'sqlite' || ext === 'sqlite3') return 'Database SQLite';
  if (ext === 'csv' || ext === 'tsv') return 'Data Tabel CSV';
  if (ext === 'xlsx' || ext === 'xls' || ext === 'xlsm' || ext === 'ods') {
    return 'Rekap Excel';
  }
  if (ext === 'json') return 'Data JSON';
  return 'Sumber Lokal';
}

function metaSumber(row: SavedSourceRow): string {
  const bagian: string[] = [];
  if (row.schema) bagian.push(row.schema);
  if (typeof row.rows === 'number' && row.rows > 0) {
    bagian.push(`${row.rows.toLocaleString('id-ID')} baris`);
  }
  return bagian.join(' • ') || jenisFile(row.file_name);
}

function parseWaktuLog(nilai?: string): Date | null {
  if (!nilai) return null;
  const langsung = new Date(nilai);
  if (!Number.isNaN(langsung.getTime())) return langsung;

  const [tanggal, jam] = nilai.split(' ');
  const [tahun, bulan, tanggalAngka] = (tanggal ?? '').split('-').map(Number);
  const [jamAngka, menit, detik] = (jam ?? '00:00:00').split(':').map(Number);
  if (!tahun || !bulan || !tanggalAngka) return null;
  return new Date(
    tahun,
    bulan - 1,
    tanggalAngka,
    jamAngka || 0,
    menit || 0,
    detik || 0,
  );
}

function bacaSumberFallback(): SavedSourceRow[] {
  try {
    const raw = localStorage.getItem(LOCAL_SOURCES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as SavedSourceRow[]) : [];
  } catch {
    return [];
  }
}

function bacaLogFallback(): SyncLogRowData[] {
  try {
    const raw = localStorage.getItem(LOCAL_LOGS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as SyncLogRowData[]) : [];
  } catch {
    return [];
  }
}

function simpanSumberFallback(rows: SavedSourceRow[]) {
  try {
    localStorage.setItem(LOCAL_SOURCES_KEY, JSON.stringify(rows));
  } catch {
    // Penyimpanan lokal bisa diblokir; sinkron server tetap dicoba.
  }
}

export function DatabaseSources({
  onNavigate,
  role = 'owner',
}: {
  onNavigate?: (screen: Screen) => void;
  role?: PeranAktif;
}) {
  const bolehUbah = permissionsFor(role).canManageLocalSources;
  const [rows, setRows] = useState<SavedSourceRow[]>([]);
  const [logs, setLogs] = useState<SyncLogRowData[]>([]);
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState('');
  const [menyimpanId, setMenyimpanId] = useState<number | null>(null);

  useEffect(() => {
    let aktif = true;

    async function muat() {
      setMemuat(true);
      setGalat('');
      let sumber: SavedSourceRow[] = [];
      let logRows: SyncLogRowData[] = [];

      if (isTauriRuntime()) {
        try {
          const { invoke } = await import('@tauri-apps/api/core');
          const [sumberEngine, logEngine] = await Promise.all([
            invoke<SavedSourceRow[]>('list_saved_sources'),
            invoke<SyncLogRowData[]>('list_sync_logs'),
          ]);
          sumber = Array.isArray(sumberEngine) ? sumberEngine : [];
          logRows = Array.isArray(logEngine) ? logEngine : [];
        } catch {
          sumber = bacaSumberFallback();
          logRows = bacaLogFallback();
        }
      } else {
        sumber = bacaSumberFallback();
        logRows = bacaLogFallback();
      }

      if (getToken()) {
        const [serverSources, serverLogs] = await Promise.all([
          tarikSumberDesktopServer(),
          tarikLogDesktopServer(),
        ]);
        if (!aktif) return;
        setRows(gabungSumber(sumber, serverSources));
        setLogs(gabungLog(logRows, serverLogs));
      } else {
        setRows(sumber);
        setLogs(logRows);
      }
      setMemuat(false);
      void dorongSumberKeServer(sumber);
      void dorongLogBaruKeServer(logRows);
    }

    void muat();
    return () => {
      aktif = false;
    };
  }, []);

  const terakhirSinkron = useMemo(() => {
    const waktu = logs
      .map((log) => parseWaktuLog(log.created_at))
      .filter((date): date is Date => date !== null)
      .sort((a, b) => b.getTime() - a.getTime())[0];
    if (!waktu) return null;
    return waktu.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }, [logs]);

  async function ubahAktif(row: SavedSourceRow, checked: boolean) {
    if (!bolehUbah || menyimpanId !== null) return;
    const sebelumnya = rows;
    const next = rows.map((item) =>
      item.id === row.id ? { ...item, enabled: checked } : item,
    );
    setRows(next);
    setMenyimpanId(row.id);
    setGalat('');

    try {
      if (!row.hanyaServer && isTauriRuntime()) {
        const { invoke } = await import('@tauri-apps/api/core');
        await invoke('set_source_enabled', {
          id: row.id,
          enabled: checked,
        });
        const logBaru = await invoke<SyncLogRowData[]>('list_sync_logs');
        const lokalLogs = Array.isArray(logBaru) ? logBaru : [];
        const serverLogs = await tarikLogDesktopServer();
        setLogs(gabungLog(lokalLogs, serverLogs));
        void dorongLogBaruKeServer(lokalLogs);
      } else if (!row.hanyaServer) {
        simpanSumberFallback(next.filter((item) => !item.hanyaServer));
      }
      await dorongSumberKeServer([{ ...row, enabled: checked }]);
    } catch {
      setRows(sebelumnya);
      setGalat('Gagal memperbarui izin sumber. Coba lagi.');
    } finally {
      setMenyimpanId(null);
    }
  }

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

        {galat ? (
          <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 font-sans text-xs text-red-700 dark:border-red-950 dark:bg-red-950/40 dark:text-red-300">
            {galat}
          </p>
        ) : null}

        <div className="flex max-h-[320px] flex-col gap-3 overflow-y-auto pr-1">
          {memuat && rows.length === 0 ? (
            [0, 1, 2].map((item) => (
              <div
                className="h-[72px] animate-pulse rounded-md border bg-muted/40"
                key={item}
              />
            ))
          ) : rows.length === 0 ? (
            <div className="rounded-md border border-dashed bg-muted/30 px-4 py-6 text-center">
              <p className="font-sans text-sm font-medium text-foreground">
                Belum ada sumber database lokal
              </p>
              <p className="mt-1 font-sans text-xs text-muted-foreground">
                Tambahkan folder atau berkas dari halaman Desktop Sync agar
                terbaca oleh agen dan tersinkron ke web.
              </p>
            </div>
          ) : (
            rows.map((source) => {
              const Icon = ikonUntukFile(source.file_name);
              return (
                <div className="group" key={source.id ?? source.file_path}>
                  <div className="relative z-10 -mb-px inline-flex max-w-full items-center gap-1.5 rounded-t-md border border-b-0 bg-muted/50 px-2.5 py-1 font-label text-xs text-muted-foreground transition-colors group-hover:border-blue-600/40">
                    <span className="truncate">{source.folder || 'Lokal'}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3 rounded-tr-md rounded-b-md border bg-muted/30 p-3 transition-colors group-hover:border-blue-600/40">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-sm border bg-card">
                        <Icon className="size-4 text-blue-600 dark:text-blue-400" />
                      </div>
                      <div className="min-w-0">
                        <span className="block truncate font-label text-sm text-foreground">
                          {source.file_name}
                        </span>
                        <span className="block truncate font-label text-xs text-muted-foreground">
                          {metaSumber(source)}
                        </span>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Badge tone={source.enabled ? 'emerald' : 'slate'}>
                        {source.enabled ? 'Synced' : 'Nonaktif'}
                      </Badge>
                      <Checkbox
                        aria-label={source.file_name}
                        checked={source.enabled}
                        disabled={!bolehUbah || menyimpanId === source.id}
                        onChange={(event) =>
                          void ubahAktif(source, event.target.checked)
                        }
                      />
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
        <span className="whitespace-nowrap font-label text-xs text-muted-foreground">
          Read-Only • Metadata
          {terakhirSinkron ? ` • ${terakhirSinkron} WIB` : ''}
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
