import { RefreshCwIcon } from 'lucide-react';
import { useRef, useState } from 'react';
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
import { permissionsFor, type PeranAktif } from '@/lib/rbac';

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

  function tambahFolder(folder: string, _name: string, files: string[] = []) {
    if (files.length === 0) {
      setStatusMsg(`Folder ${folder} tidak berisi file`);
      return;
    }
    const sekarang = Date.now();
    const baru: SumberLokal[] = files.map((filePath, i) => {
      const namaFile = filePath.split(/[\\/]/).pop() || filePath;
      const ext = namaFile.split('.').pop()?.toLowerCase() ?? '';
      return {
        id: `sumber-${sekarang}-${i}`,
        name: namaFile,
        folder,
        kind: 'Sumber Baru Lokal',
        schema: ext ? `File .${ext}` : 'Watcher Aktif',
        count: 'Read-Only',
        icon: ikonUntukFile(namaFile),
        status: 'Synced',
      };
    });
    setSumber((prev) => [...prev, ...baru]);
    setAktif((prev) => {
      const next = { ...prev };
      for (const item of baru) next[item.name] = true;
      return next;
    });
    setStatusMsg(`${files.length} file dari ${folder} ditambahkan ke engine`);
  }

  function toggleSumber(name: string, checked: boolean) {
    setAktif((prev) => ({ ...prev, [name]: checked }));
  }

  return (
    <div className="flex min-h-full w-full flex-col">
      <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-4 border-b bg-card px-5 py-3.5 lg:px-8">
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
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-5 lg:p-8">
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
