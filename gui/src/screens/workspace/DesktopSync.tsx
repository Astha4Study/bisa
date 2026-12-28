import { RefreshCwIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ButtonPrimary } from '@/components/pixel-button';
import { EngineBridgeCard } from '@/components/desktop-sync/EngineBridgeCard';
import { EngineTelemetryStrip } from '@/components/desktop-sync/EngineTelemetryStrip';
import { FolderSourceGrid } from '@/components/desktop-sync/FolderSourceGrid';
import { SyncLogTable } from '@/components/desktop-sync/SyncLogTable';
import {
  ikonUntukFile,
  logAwal,
  sumberAwal,
  type SumberLokal,
} from '@/components/desktop-sync/desktop-sync-data';
import { isTauriRuntime } from '@/lib/api';
import { permissionsFor, type PeranAktif } from '@/lib/rbac';

interface SavedSource {
  id: number;
  folder: string;
  file_name: string;
  file_path: string;
  enabled: boolean;
}

function mapSaved(rows: SavedSource[]): SumberLokal[] {
  return rows.map((r) => {
    const ext = r.file_name.split('.').pop()?.toLowerCase() ?? '';
    return {
      id: `db-${r.id}`,
      dbId: r.id,
      name: r.file_name,
      folder: r.folder,
      kind: 'Sumber Baru Lokal',
      schema: ext ? `File .${ext}` : 'Watcher Aktif',
      count: 'Read-Only',
      icon: ikonUntukFile(r.file_name),
      status: 'Synced',
    };
  });
}

const LOCAL_KEY = 'bisa.local.sources';

export function DesktopSync({ role }: { role: PeranAktif }) {
  const izin = permissionsFor(role);
  const [sumber, setSumber] = useState<SumberLokal[]>(sumberAwal);
  const [aktif, setAktif] = useState<Record<string, boolean>>(
    Object.fromEntries(sumberAwal.map((s) => [s.name, true])),
  );
  const [statusMsg, setStatusMsg] = useState('Terakhir sinkron: 2 menit lalu');
  const [watcherPaused, setWatcherPaused] = useState(false);
  const [filter, setFilter] = useState('all');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function sinkronkanSekarang() {
    setStatusMsg(`Menyinkronkan ${sumber.length} folder lokal...`);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setStatusMsg('Terakhir sinkron: Baru saja (1,821 baris)');
    }, 450);
  }

  function toggleWatcher() {
    const next = !watcherPaused;
    setWatcherPaused(next);
    setStatusMsg(
      next
        ? 'Watcher dijeda sementara'
        : 'Watcher aktif • Memantau perubahan lokal',
    );
  }

  useEffect(() => {
    async function muat() {
      if (isTauriRuntime()) {
        try {
          const { invoke } = await import('@tauri-apps/api/core');
          const rows = await invoke<SavedSource[]>('list_saved_sources');
          const mapped = mapSaved(rows);
          setSumber(mapped);
          setAktif(
            Object.fromEntries(mapped.map((s, i) => [s.name, rows[i]?.enabled ?? true])),
          );
          return;
        } catch {
          // lanjut fallback localStorage
        }
      }
      try {
        const raw = localStorage.getItem(LOCAL_KEY);
        if (raw) {
          const rows = JSON.parse(raw) as SavedSource[];
          const mapped = mapSaved(rows);
          setSumber(mapped);
          setAktif(
            Object.fromEntries(mapped.map((s, i) => [s.name, rows[i]?.enabled ?? true])),
          );
        }
      } catch {
        // abaikan data rusak
      }
    }
    void muat();
  }, []);

  async function tambahFolder(folder: string, _name: string, files: string[] = []) {
    if (files.length === 0) {
      setStatusMsg(`Folder ${folder} tidak berisi file`);
      return;
    }
    if (isTauriRuntime()) {
      try {
        const { invoke } = await import('@tauri-apps/api/core');
        const rows = await invoke<SavedSource[]>('add_saved_folder', { folder, files });
        const mapped = mapSaved(rows);
        setSumber(mapped);
        setAktif((prev) => {
          const next = { ...prev };
          for (const item of mapped) if (!(item.name in next)) next[item.name] = true;
          return next;
        });
        setStatusMsg(`${files.length} file dari ${folder} ditambahkan ke engine`);
        return;
      } catch (err) {
        setStatusMsg(`Gagal menyimpan folder: ${String(err)}`);
        return;
      }
    }
    const sekarang = Date.now();
    const rows: SavedSource[] = files.map((filePath, i) => ({
      id: sekarang + i,
      folder,
      file_name: filePath.split(/[\/]/).pop() || filePath,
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
    setSumber((prev) => [...prev, ...mapped]);
    setAktif((prev) => {
      const next = { ...prev };
      for (const item of mapped) next[item.name] = true;
      return next;
    });
    setStatusMsg(`${files.length} file dari ${folder} ditambahkan ke engine`);
  }

  async function hapusSumber(name: string) {
    const item = sumber.find((s) => s.name === name);
    if (!item) return;
    if (item.dbId != null && isTauriRuntime()) {
      try {
        const { invoke } = await import('@tauri-apps/api/core');
        const rows = await invoke<SavedSource[]>('delete_saved_source', { id: item.dbId });
        setSumber(mapSaved(rows));
        setAktif((prev) => {
          const next = { ...prev };
          delete next[name];
          return next;
        });
        setStatusMsg(`${name} dihapus dari engine`);
        return;
      } catch (err) {
        setStatusMsg(`Gagal menghapus sumber: ${String(err)}`);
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
    setStatusMsg(`${name} dihapus dari engine`);
  }

  function toggleSumber(name: string, checked: boolean) {
    setAktif((prev) => ({ ...prev, [name]: checked }));
    const item = sumber.find((s) => s.name === name);
    if (item?.dbId != null && isTauriRuntime()) {
      void import('@tauri-apps/api/core').then(({ invoke }) =>
        invoke('set_source_enabled', { id: item.dbId, enabled: checked }).catch(() => undefined),
      );
    }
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
            onToggleWatcher={toggleWatcher}
            statusMsg={statusMsg}
            watcherPaused={watcherPaused}
          />
        </div>

        <EngineTelemetryStrip />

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
            logs={logAwal}
            onFilterChange={setFilter}
            sources={sumber.map((s) => s.name)}
          />
        </div>
      </main>
    </div>
  );
}
