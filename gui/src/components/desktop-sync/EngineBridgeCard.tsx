import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ChevronRightIcon, LockIcon, NetworkIcon } from 'lucide-react';
import { useRef } from 'react';
import gerobakFeatures from '@/assets/illustration/gerobak-features.png';
import { Badge, Card } from '@/components/ui/card';

gsap.registerPlugin(useGSAP);

export interface EngineBridgeCardProps {
  folderCount: number;
  namaPerangkat: string;
  portLokal: number | null;
  pid: number | null;
  latensi: number | null;
  statusMsg: string;
}

export function EngineBridgeCard({
  folderCount,
  namaPerangkat,
  portLokal,
  pid,
  latensi,
  statusMsg,
}: EngineBridgeCardProps) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
        return;
      }
      const mm = gsap.matchMedia(ref);

      mm.add(
        {
          // horizontal di md ke atas, vertikal di HP
          wide: '(min-width: 48rem)',
          narrow: '(max-width: 47.999rem)',
          reduce: '(prefers-reduced-motion: reduce)',
        },
        (context) => {
          const { wide, reduce } = context.conditions as {
            wide: boolean;
            reduce: boolean;
          };
          if (reduce) return;

          // dot selalu berada di dalam jalurnya, tidak pernah melewati ujung
          const from = wide
            ? { left: '0%', xPercent: 0 }
            : { top: '0%', yPercent: 0 };
          const to = wide
            ? { left: '100%', xPercent: -100 }
            : { top: '100%', yPercent: -100 };
          const move = {
            ...to,
            autoAlpha: 1,
            duration: 0.7,
            immediateRender: false,
          };

          gsap
            .timeline({ repeat: -1, repeatDelay: 0.3 })
            .fromTo(
              '[data-dot-in]',
              { ...from, autoAlpha: 1 },
              { ...move, ease: 'power1.in' },
            )
            .set('[data-dot-in]', { autoAlpha: 0 })
            .to('[data-lock]', {
              scale: 1.12,
              duration: 0.18,
              yoyo: true,
              repeat: 1,
              ease: 'power2.out',
            })
            .fromTo(
              '[data-dot-out]',
              { ...from, autoAlpha: 1 },
              { ...move, ease: 'power1.out' },
            )
            .set('[data-dot-out]', { autoAlpha: 0 })
            .to('[data-arrow]', {
              scale: 1.4,
              duration: 0.15,
              yoyo: true,
              repeat: 1,
            });
        },
      );
    },
    { scope: ref },
  );

  return (
    <div ref={ref}>
      <Card>
        {/* Top Device & Executable Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/40 px-4 py-3 sm:px-5">
          <div className="flex flex-wrap items-center gap-2.5">
            <Badge tone="emerald">
              <span className="size-2 animate-pulse rounded-full bg-emerald-500 motion-reduce:animate-none" />
              {namaPerangkat}
            </Badge>
            <span className="font-label text-xs text-muted-foreground">
              Port Lokal: {portLokal ?? '—'} • PID {pid ?? '—'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-label text-xs text-muted-foreground tabular-nums">
              Latensi Lokal: {latensi !== null ? `${latensi} ms` : '—'}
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
        <div className="flex flex-col justify-between gap-6 p-4 sm:p-5 lg:flex-row lg:items-center">
          <div className="flex min-w-0 flex-1 flex-col items-stretch md:flex-row md:items-center">
            <div className="flex min-w-45 flex-1 items-center gap-3 rounded-md border bg-muted/40 p-3">
              <img
                alt="Ilustrasi pixel art Gerobak Bakso BISA Desktop"
                className="size-11 shrink-0 object-contain [image-rendering:pixelated]"
                height={88}
                src={gerobakFeatures}
                width={88}
              />
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="font-label text-xs text-muted-foreground">
                  Perangkat Terhubung
                </span>
                <span className="truncate font-title text-sm font-semibold text-foreground">
                  {namaPerangkat}
                </span>
                <span className="font-label text-xs text-muted-foreground">
                  {folderCount} File Read-Only
                </span>
              </div>
            </div>

            {/* jalur masuk, badge, jalur keluar, panah: berurutan sehingga tidak saling menimpa */}
            <div
              aria-hidden="true"
              className="flex h-32 shrink-0 flex-col items-center md:h-8 md:w-56 md:flex-row md:px-1"
            >
              <div className="relative flex-1 self-stretch">
                <span className="absolute inset-y-0 left-1/2 -ml-px w-0.5 bg-foreground/30 md:inset-x-0 md:inset-y-auto md:top-1/2 md:-mt-px md:ml-0 md:h-0.5 md:w-auto" />
                <span
                  className="invisible absolute left-1/2 top-0 -ml-1 size-2 rounded-full bg-emerald-500 md:left-0 md:top-1/2 md:-mt-1 md:ml-0"
                  data-dot-in
                />
              </div>

              <span
                className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border bg-card px-2.5 py-1 text-muted-foreground shadow-sm"
                data-lock
              >
                <LockIcon className="size-3" />
                <span className="font-label text-xs">AES-256</span>
              </span>

              <div className="relative flex-1 self-stretch">
                <span className="absolute inset-y-0 left-1/2 -ml-px w-0.5 bg-foreground/30 md:inset-x-0 md:inset-y-auto md:top-1/2 md:-mt-px md:ml-0 md:h-0.5 md:w-auto" />
                <span
                  className="invisible absolute left-1/2 top-0 -ml-1 size-2 rounded-full bg-emerald-500 md:left-0 md:top-1/2 md:-mt-1 md:ml-0"
                  data-dot-out
                />
              </div>

              <span
                className="-mt-1 flex shrink-0 text-foreground/70 md:-ml-1 md:mt-0"
                data-arrow
              >
                <ChevronRightIcon className="size-4 rotate-90 md:rotate-0" />
              </span>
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
        </div>
      </Card>
    </div>
  );
}
