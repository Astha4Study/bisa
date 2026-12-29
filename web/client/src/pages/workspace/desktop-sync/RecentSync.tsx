import {
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  SyncLogTable,
  type SyncLogEntry,
  type SyncStatus,
} from '@/components/table/sync-log-table';
import { Skeleton } from '@/components/ui/skeleton';
import {
  type DesktopSource,
  type DesktopSyncLog,
  listDesktopLogs,
  listDesktopSources,
} from '@/lib/auth';

function formatUkuran(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function statusDari(nilai: string): SyncStatus {
  if (nilai === 'Gagal') return 'failed';
  if (nilai === 'Menunggu Gate') return 'pending';
  return 'success';
}

function mapLog(log: DesktopSyncLog): SyncLogEntry {
  const dt = new Date(log.created_at);
  const valid = !Number.isNaN(dt.getTime());
  return {
    id: log.id,
    time: valid
      ? dt.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
      : '-',
    date: valid
      ? dt.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
      : '-',
    source: log.source,
    folder: log.folder,
    change: log.change,
    detail: log.detail,
    status: statusDari(log.status),
    duration: `${log.duration_ms} ms`,
    size: formatUkuran(log.size_bytes),
  };
}

function logDariSumber(sumber: DesktopSource[]): SyncLogEntry[] {
  return sumber.map((s) => ({
    id: `sumber-${s.id}`,
    time: 'Terkoneksi',
    date: 'Aktif',
    source: s.file_name,
    folder: s.folder,
    change: 'Sumber terhubung',
    detail: `${s.schema || s.kind || 'Sumber lokal'} • ${s.rows} baris terbaca`,
    status: 'success',
    duration: '-',
    size: '-',
  }));
}

export default function RecentSync() {
  const [filter, setFilter] = useState('all');
  const [logs, setLogs] = useState<SyncLogEntry[]>([]);
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState('');

  useEffect(() => {
    let aktif = true;
    async function muat() {
      setMemuat(true);
      setGalat('');
      try {
        const [rowsLog, sumber] = await Promise.all([
          listDesktopLogs(),
          listDesktopSources().catch(() => [] as DesktopSource[]),
        ]);
        if (!aktif) return;
        const mapped = rowsLog.map(mapLog);
        const terpakai = new Set(mapped.map((l) => l.source));
        setLogs([
          ...mapped,
          ...logDariSumber(sumber.filter((s) => !terpakai.has(s.file_name))),
        ]);
      } catch (error) {
        if (!aktif) return;
        setLogs([]);
        setGalat(
          error instanceof Error
            ? error.message
            : 'Gagal memuat log sinkronisasi.',
        );
      } finally {
        if (aktif) setMemuat(false);
      }
    }
    void muat();
    return () => {
      aktif = false;
    };
  }, []);

  const sources = useMemo(
    () => Array.from(new Set(logs.map((entry) => entry.source))),
    [logs],
  );
  const visible =
    filter === 'all'
      ? logs
      : logs.filter((entry) => entry.source === filter);

  return (
    <section className="overflow-hidden rounded-lg border bg-card shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/40 px-5 py-4 lg:px-6">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="font-title text-base font-semibold tracking-tight text-foreground">
            Log Sinkronisasi Terbaru
          </h2>
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-label text-xs text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
            AES-256 • Read-Only
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="whitespace-nowrap font-label text-xs text-muted-foreground">
            Filter:
          </span>
          <select
            className="rounded-sm border bg-card py-1.5 pr-8 pl-2.5 font-label text-xs text-foreground focus-visible:border-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            onChange={(event) => setFilter(event.target.value)}
            value={filter}
          >
            <option value="all">Semua Sumber ({logs.length})</option>
            {sources.map((source) => (
              <option key={source} value={source}>
                {source}
              </option>
            ))}
          </select>
        </div>
      </div>

      {memuat ? (
        <div className="p-5 lg:p-6">
          <div className="flex flex-col gap-3">
            {[1, 2, 3].map((key) => (
              <Skeleton className="h-12 w-full rounded-sm" key={key} />
            ))}
          </div>
        </div>
      ) : galat ? (
        <p
          className="px-5 py-6 font-sans text-sm text-red-700 dark:text-red-300 lg:px-6"
          role="alert"
        >
          {galat}
        </p>
      ) : visible.length === 0 ? (
        <p className="px-5 py-6 font-sans text-sm text-muted-foreground lg:px-6">
          Belum ada log sinkronisasi. Sinkronkan dari aplikasi desktop untuk
          mengirim data ke akun ini.
        </p>
      ) : (
        <SyncLogTable entries={visible} />
      )}
    </section>
  );
}
