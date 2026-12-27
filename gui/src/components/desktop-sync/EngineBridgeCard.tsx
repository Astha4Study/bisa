import {
  ArrowRightIcon,
  CloudIcon,
  LockIcon,
  PauseCircleIcon,
  PlayCircleIcon,
} from 'lucide-react';
import { Badge, Card } from '@/components/ui/card';
import { ButtonSecondary } from '@/components/pixel-button';

export interface EngineBridgeCardProps {
  folderCount: number;
  watcherPaused: boolean;
  statusMsg: string;
  onToggleWatcher: () => void;
}

export function EngineBridgeCard({
  folderCount,
  watcherPaused,
  statusMsg,
  onToggleWatcher,
}: EngineBridgeCardProps) {
  return (
    <Card>
      {/* Top Device & Executable Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/40 px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-2.5">
          <Badge tone="emerald">
            <span className="size-2 rounded-full bg-emerald-500" />
            BISA_Desktop_v1.0.2.exe
          </Badge>
          <span className="font-label text-xs text-muted-foreground">
            Port Lokal: 48120 • PID 8412
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-label text-xs text-muted-foreground tabular-nums">
            Latensi Lokal: 14 ms
          </span>
          <span
            className="font-label text-xs text-emerald-700 tabular-nums dark:text-emerald-300"
            id="sync-status-msg"
          >
            {statusMsg}
          </span>
        </div>
      </div>

      {/* Pipeline + Action Controls */}
      <div className="flex flex-col justify-between gap-5 p-4 sm:p-5 lg:flex-row lg:items-center">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3 sm:flex-nowrap">
          <div className="flex min-w-[180px] flex-1 items-center gap-3 rounded-md border bg-muted/30 p-3">
            <img
              alt="Ilustrasi pixel art Gerobak Bakso BISA Desktop"
              className="pixel-art-blend h-11 w-11 shrink-0 object-contain"
              src="https://lh3.googleusercontent.com/aida/ALJJyrDrOc3ysrInNzX_HWhV1fCmGELZEMDwaslB3VgpFNuR7e1fVjgqXcnvLpQsSdhgS9l8sPh7FReAU_f62mGuFxndLcefj5Xbt-mxOb9ZM1m-p18xdegccbtO2sVju02pnsf-U0ZzVja9A2QLkPJsefykPQ1NgDqFv1EqwOqhFICAnnjBbhhbA9H60ir2JWpZvqAkN-dWDkrdRFJKE96ni6osiW4jqFsRlPcLCcpFH6V2tDp3fSaG7R1CZ9Q2Ng"
            />
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="font-label text-xs text-muted-foreground">
                Folder Lokal Terpantau
              </span>
              <span className="truncate font-title text-base font-semibold text-foreground">
                {folderCount} File Read-Only
              </span>
            </div>
          </div>

          <div className="hidden shrink-0 flex-col items-center gap-0.5 px-1 sm:flex">
            <span className="inline-flex items-center gap-1 rounded-sm bg-blue-50 px-2 py-0.5 font-label text-xs text-blue-700 dark:bg-blue-950 dark:text-blue-300">
              <LockIcon className="size-3" />
              Terenkripsi
            </span>
            <ArrowRightIcon className="size-4 text-blue-600 dark:text-blue-400" />
          </div>

          <div className="flex min-w-[180px] flex-1 items-center gap-3 rounded-md border bg-muted/30 p-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-sm bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
              <CloudIcon className="size-5" />
            </div>
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="font-label text-xs text-muted-foreground">
                Workspace Cloud BISA
              </span>
              <span className="truncate font-title text-base font-semibold text-foreground">
                Tanpa Hak Write
              </span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2.5 sm:flex-nowrap">
          <ButtonSecondary
            className="px-4 py-2"
            onClick={onToggleWatcher}
            type="button"
          >
            {watcherPaused ? (
              <PlayCircleIcon className="size-4 text-emerald-600" />
            ) : (
              <PauseCircleIcon className="size-4 text-amber-600" />
            )}
            <span className="font-label text-xs">
              {watcherPaused ? 'Lanjutkan Watcher' : 'Jeda Watcher'}
            </span>
          </ButtonSecondary>
        </div>
      </div>
    </Card>
  );
}
