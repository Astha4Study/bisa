import { DatabaseIcon, FolderOpenIcon, TableIcon } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import {
  type DesktopSource,
  type DesktopSyncLog,
  listDesktopLogs,
  listDesktopSources,
  saveDesktopSources,
} from '@/lib/auth';

function ikonUntukFile(source: DesktopSource) {
  const nama = source.file_name.toLowerCase();
  const jenis = source.kind.toLowerCase();
  if (
    jenis.includes('sqlite') ||
    jenis.includes('database') ||
    nama.endsWith('.db') ||
    nama.endsWith('.sqlite') ||
    nama.endsWith('.sqlite3')
  ) {
    return DatabaseIcon;
  }
  if (
    jenis.includes('excel') ||
    jenis.includes('csv') ||
    nama.endsWith('.xlsx') ||
    nama.endsWith('.xls') ||
    nama.endsWith('.xlsm') ||
    nama.endsWith('.ods') ||
    nama.endsWith('.csv') ||
    nama.endsWith('.tsv')
  ) {
    return TableIcon;
  }
  return FolderOpenIcon;
}

function metaSumber(source: DesktopSource): string {
  const detail =
    source.rows > 0
      ? `${source.rows.toLocaleString('id-ID')} baris`
      : source.schema || source.kind || 'Metadata lokal';
  return `${source.folder || 'Lokal'} • ${detail}`;
}

function waktuTerakhir(
  sources: DesktopSource[],
  logs: DesktopSyncLog[],
): Date | null {
  const waktu: Date[] = [];
  for (const log of logs) {
    const date = new Date(log.created_at);
    if (!Number.isNaN(date.getTime())) waktu.push(date);
  }
  for (const source of sources) {
    const date = new Date(source.updated_at);
    if (!Number.isNaN(date.getTime())) waktu.push(date);
  }
  if (waktu.length === 0) return null;
  return new Date(Math.max(...waktu.map((date) => date.getTime())));
}

function formatRelatif(date: Date): string {
  const detik = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (detik < 10) return 'Baru saja';
  if (detik < 60) return `${detik} detik lalu`;
  const menit = Math.floor(detik / 60);
  if (menit < 60) return `${menit} mnt lalu`;
  const jam = Math.floor(menit / 60);
  if (jam < 24) return `${jam} jam lalu`;
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
  });
}

export default function DesktopStatus() {
  const [sources, setSources] = useState<DesktopSource[]>([]);
  const [logs, setLogs] = useState<DesktopSyncLog[]>([]);
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState('');
  const [menyimpan, setMenyimpan] = useState<string | null>(null);

  const muat = useCallback(async (diam = false) => {
    if (!diam) setMemuat(true);
    try {
      const [sumber, logRows] = await Promise.all([
        listDesktopSources(),
        listDesktopLogs().catch(() => [] as DesktopSyncLog[]),
      ]);
      setSources(sumber);
      setLogs(logRows);
      setGalat('');
    } catch (error) {
      if (!diam) {
        setSources([]);
        setGalat(
          error instanceof Error
            ? error.message
            : 'Gagal memuat status sinkronisasi desktop.',
        );
      }
    } finally {
      if (!diam) setMemuat(false);
    }
  }, []);

  useEffect(() => {
    void muat();
    const timer = window.setInterval(() => void muat(true), 15_000);
    const segarkan = () => {
      if (document.visibilityState === 'visible') void muat(true);
    };
    window.addEventListener('focus', segarkan);
    document.addEventListener('visibilitychange', segarkan);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', segarkan);
      document.removeEventListener('visibilitychange', segarkan);
    };
  }, [muat]);

  async function ubahAktif(source: DesktopSource, checked: boolean) {
    const sebelumnya = sources;
    const next = sources.map((item) =>
      item.id === source.id ? { ...item, enabled: checked } : item,
    );
    setSources(next);
    setMenyimpan(source.id);
    setGalat('');

    try {
      const payload = next.map(({ updated_at: _updatedAt, ...rest }) => rest);
      const tersimpan = await saveDesktopSources(payload);
      setSources(tersimpan);
    } catch {
      setSources(sebelumnya);
      setGalat('Gagal menyimpan perubahan sinkronisasi. Coba lagi.');
    } finally {
      setMenyimpan(null);
    }
  }

  const terakhir = waktuTerakhir(sources, logs);
  const tampilkanSkeleton = memuat && sources.length === 0;
  const badge =
    memuat && sources.length === 0
      ? {
          teks: 'Memuat',
          kelas:
            'bg-muted text-muted-foreground dark:bg-muted dark:text-muted-foreground',
        }
      : galat && sources.length === 0
        ? {
            teks: 'Gagal',
            kelas: 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300',
          }
        : sources.length > 0
          ? {
              teks: 'Aktif',
              kelas:
                'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
            }
          : {
              teks: 'Belum ada',
              kelas:
                'bg-muted text-muted-foreground dark:bg-muted dark:text-muted-foreground',
            };

  return (
    <section className="flex h-full flex-col justify-between gap-4 rounded-lg border bg-card p-5 shadow-sm lg:col-span-5 lg:p-6">
      <div className="flex flex-col gap-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-title text-base font-semibold tracking-tight text-foreground">
            Sinkronisasi Desktop (.exe)
          </h2>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 ${badge.kelas}`}
          >
            <span
              aria-hidden="true"
              className={`size-1.5 rounded-full ${
                badge.teks === 'Aktif'
                  ? 'bg-emerald-500'
                  : 'bg-current opacity-60'
              }`}
            />
            <span className="font-label text-xs">{badge.teks}</span>
          </span>
        </div>

        {galat ? (
          <p
            className="rounded-md border border-red-200 bg-red-50 px-3 py-2 font-sans text-xs text-red-700 dark:border-red-950 dark:bg-red-950/40 dark:text-red-300"
            role="alert"
          >
            {galat}
          </p>
        ) : null}

        <div className="flex max-h-[320px] flex-col gap-2.5 overflow-y-auto pr-1">
          {tampilkanSkeleton ? (
            [0, 1, 2].map((item) => (
              <div
                className="h-[68px] animate-pulse rounded-md border bg-muted/40"
                key={item}
              />
            ))
          ) : sources.length === 0 ? (
            <div className="rounded-md border border-dashed bg-muted/30 px-4 py-6 text-center">
              <p className="font-sans text-sm font-medium text-foreground">
                Belum ada sumber desktop
              </p>
              <p className="mt-1 font-sans text-xs text-muted-foreground">
                Buka BISA Desktop dan tambahkan folder atau database lokal.
                Metadata sumber akan tampil di sini setelah sinkron.
              </p>
            </div>
          ) : (
            sources.map((source) => {
              const Icon = ikonUntukFile(source);
              return (
                <div
                  className="flex items-center justify-between gap-3 rounded-md border bg-muted/40 p-3"
                  key={source.id}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Icon
                      aria-hidden="true"
                      className="size-4 shrink-0 text-muted-foreground"
                    />
                    <div className="min-w-0">
                      <span className="block truncate font-label text-sm text-foreground">
                        {source.file_name}
                      </span>
                      <span className="block truncate font-label text-xs tabular-nums text-muted-foreground">
                        {metaSumber(source)}
                      </span>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 font-label text-xs ${
                        source.enabled
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {source.enabled ? 'Synced' : 'Nonaktif'}
                    </span>
                    <Checkbox
                      checked={source.enabled}
                      className="data-checked:border-blue-600 data-checked:bg-blue-600 data-checked:text-white dark:data-checked:bg-blue-600"
                      disabled={menyimpan === source.id}
                      onCheckedChange={(value) =>
                        void ubahAktif(source, value === true)
                      }
                    />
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
        </span>
        <span className="whitespace-nowrap font-label text-xs tabular-nums text-foreground">
          {terakhir ? formatRelatif(terakhir) : 'Belum sinkron'}
        </span>
      </div>
    </section>
  );
}
