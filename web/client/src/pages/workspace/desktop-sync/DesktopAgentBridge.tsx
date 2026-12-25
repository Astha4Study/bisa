import {
  ArrowRightIcon,
  DownloadIcon,
  LockIcon,
  NetworkIcon,
  RefreshCwIcon,
} from 'lucide-react';
import GerobakFeatures from '@/assets/illustration/gerobak-features.png';
import { ButtonPrimary, ButtonSecondary } from '@/components/pixel-button';

export default function DesktopAgentBridge() {
  return (
    <section className="overflow-hidden rounded-lg border bg-card shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/40 px-5 py-3 lg:px-6">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
            <span
              aria-hidden="true"
              className="size-2 animate-pulse rounded-full bg-emerald-500"
            />
            <span className="font-label text-xs">BISA_Desktop_v1.0.2.exe</span>
          </span>
          <span className="font-label text-xs text-muted-foreground">
            LAPTOP-KASIR-01 • Windows 11 64-bit
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-label text-xs tabular-nums text-muted-foreground">
            Latensi Lokal: 14 ms
          </span>
          <span className="font-label text-xs tabular-nums text-emerald-700 dark:text-emerald-300">
            Terakhir sinkron: 2 menit lalu
          </span>
        </div>
      </div>

      <div className="flex flex-col justify-between gap-6 p-5 lg:flex-row lg:items-center lg:p-6">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3 sm:flex-nowrap">
          <div className="flex min-w-45 flex-1 items-center gap-3 rounded-md border bg-muted/40 p-3">
            <img
              alt="Ilustrasi pixel art Gerobak Bakso BISA Desktop"
              className="size-11 shrink-0 object-contain [image-rendering:pixelated]"
              height={88}
              src={GerobakFeatures}
              width={88}
            />
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="font-label text-xs text-muted-foreground">
                Sumber Kasir Lokal
              </span>
              <span className="truncate font-title text-sm font-semibold text-foreground">
                3 File Read-Only
              </span>
            </div>
          </div>

          <div className="hidden shrink-0 flex-col items-center gap-0.5 px-1 sm:flex">
            <span className="inline-flex items-center gap-1 rounded-sm bg-muted px-2 py-0.5 text-muted-foreground">
              <LockIcon aria-hidden="true" className="size-3" />
              <span className="font-label text-xs">AES-256</span>
            </span>
            <ArrowRightIcon
              aria-hidden="true"
              className="size-4 text-foreground"
            />
          </div>

          <div className="flex min-w-45 flex-1 items-center gap-3 rounded-md border bg-muted/40 p-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-sm bg-muted text-muted-foreground">
              <NetworkIcon aria-hidden="true" className="size-5" />
            </div>
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="font-label text-xs text-muted-foreground">
                Konektor Desktop
              </span>
              <span className="truncate font-title text-sm font-semibold text-foreground">
                Tanpa Hak Write
              </span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2.5 sm:flex-nowrap">
          <ButtonPrimary className="gap-2" type="button">
            <RefreshCwIcon aria-hidden="true" className="size-4" />
            <span className="whitespace-nowrap">Sinkronkan Sekarang</span>
          </ButtonPrimary>
          <ButtonSecondary className="gap-2" to="/download">
            <DownloadIcon aria-hidden="true" className="size-4" />
            <span className="whitespace-nowrap">Unduh .exe</span>
          </ButtonSecondary>
        </div>
      </div>
    </section>
  );
}
