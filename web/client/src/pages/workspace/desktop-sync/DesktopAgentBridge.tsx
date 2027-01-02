import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import {
  ChevronRightIcon,
  DownloadIcon,
  LockIcon,
  NetworkIcon,
  RefreshCwIcon,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import GerobakFeatures from '@/assets/illustration/gerobak-features.png';
import { ButtonPrimary, ButtonSecondary } from '@/components/pixel-button';
import { DesktopBridgeSkeleton } from '@/components/skeleton';
import {
  hasDownloadedDesktop,
  isDeviceConnected,
  listDesktopLogs,
  listDesktopSources,
  listDevices,
  markDesktopDownloaded,
  markDeviceConnected,
} from '@/lib/auth';

gsap.registerPlugin(useGSAP);

const LAST_SYNC_KEY = 'bisa.desktop.lastSync';
// Perangkat dianggap terhubung jika ada aktivitas sinkron dalam 5 menit terakhir.
const BATAS_TERHUBUNG_MS = 5 * 60 * 1000;

function bacaWaktuSinkron(): number | null {
  try {
    const nilai = Number(localStorage.getItem(LAST_SYNC_KEY));
    return Number.isFinite(nilai) && nilai > 0 ? nilai : null;
  } catch {
    return null;
  }
}

function formatWaktuSinkron(waktu: number | null): string {
  if (!waktu) return 'Belum pernah sinkron';
  const detik = Math.max(0, Math.floor((Date.now() - waktu) / 1000));
  if (detik < 10) return 'Baru saja';
  if (detik < 60) return `${detik} detik lalu`;
  const menit = Math.floor(detik / 60);
  if (menit < 60) return `${menit} menit lalu`;
  const jam = Math.floor(menit / 60);
  if (jam < 24) return `${jam} jam lalu`;
  return new Date(waktu).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function DesktopAgentBridge() {
  const ref = useRef<HTMLElement>(null);
  const [tersinkron, setTersinkron] = useState(isDeviceConnected);
  const [terunduh, setTerunduh] = useState(hasDownloadedDesktop);
  const [namaPerangkat, setNamaPerangkat] = useState<string | null>(null);
  const [lastSync, setLastSync] = useState<number | null>(bacaWaktuSinkron);
  const [latensi, setLatensi] = useState<number | null>(null);
  const [memuat, setMemuat] = useState(true);

  const muatStatus = useCallback(async () => {
    const mulai = performance.now();
    const [devices, sources, logs] = await Promise.all([
      listDevices().catch(() => []),
      listDesktopSources().catch(() => []),
      listDesktopLogs().catch(() => []),
    ]);
    setLatensi(Math.max(1, Math.round(performance.now() - mulai)));

    const desktop = devices
      .filter((device) => device.device_type === 'desktop')
      .sort(
        (a, b) => Date.parse(b.last_seen_at) - Date.parse(a.last_seen_at),
      )[0];
    if (desktop?.device_name) setNamaPerangkat(desktop.device_name);

    // Waktu aktivitas terbaru dari server: log, perangkat, atau sumber.
    const waktu = [
      ...logs.map((log) => Date.parse(log.created_at)),
      ...sources.map((source) => Date.parse(source.updated_at)),
      ...(desktop ? [Date.parse(desktop.last_seen_at)] : []),
    ]
      .filter((nilai) => Number.isFinite(nilai))
      .sort((a, b) => b - a)[0];

    const baru =
      typeof waktu === 'number' && Date.now() - waktu <= BATAS_TERHUBUNG_MS;
    setTersinkron(baru);
    if (baru) markDeviceConnected();
    if (typeof waktu === 'number') {
      setLastSync((lama) => (lama && lama >= waktu ? lama : waktu));
      setTersinkron(baru);
    }
  }, []);

  useEffect(() => {
    let aktif = true;
    void muatStatus()
      .catch(() => {
        if (aktif) setTersinkron(false);
      })
      .finally(() => {
        if (aktif) setMemuat(false);
      });
    return () => {
      aktif = false;
    };
  }, [muatStatus]);

  const namaTampil =
    namaPerangkat ?? (tersinkron ? 'BISA Desktop' : 'Belum ada perangkat');

  async function sinkronkan() {
    try {
      await muatStatus();
    } catch {
      setTersinkron(false);
    }
  }

  useGSAP(
    () => {
      // Hook pertama kali jalan saat masih merender skeleton (ref belum terpasang).
      if (memuat || !ref.current) return;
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

      return () => mm.revert();
    },
    { scope: ref, dependencies: [memuat] },
  );

  if (memuat) return <DesktopBridgeSkeleton />;

  return (
    <section
      ref={ref}
      className="overflow-hidden rounded-lg border bg-card shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/40 px-5 py-3 lg:px-6">
        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className={
              tersinkron
                ? 'inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                : 'inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-0.5 text-amber-700 dark:bg-amber-900 dark:text-amber-200'
            }
          >
            <span
              aria-hidden="true"
              className={`size-2 rounded-full ${tersinkron ? 'animate-pulse bg-emerald-500 motion-reduce:animate-none' : 'bg-amber-500'}`}
            />
            <span className="font-label text-xs">
              {tersinkron ? 'Desktop Terhubung' : 'Belum terhubung'}
            </span>
          </span>
          <span className="font-label text-xs text-muted-foreground">
            {tersinkron
              ? namaTampil
              : 'Hubungkan aplikasi desktop untuk memantau perangkat'}
          </span>
        </div>
        <div className="flex items-center gap-3">
          {tersinkron ? (
            <>
              <span className="font-label text-xs tabular-nums text-muted-foreground">
                Latensi Server: {latensi !== null ? `${latensi} ms` : '—'}
              </span>
              <span className="font-label text-xs tabular-nums text-emerald-700 dark:text-emerald-300">
                Terakhir sinkron: {formatWaktuSinkron(lastSync)}
              </span>
            </>
          ) : (
            <span className="font-label text-xs text-muted-foreground">
              Belum ada data sinkronisasi
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-col justify-between gap-6 p-5 lg:p-6 xl:flex-row xl:items-center">
        <div className="flex min-w-0 flex-1 flex-col items-stretch md:flex-row md:items-center">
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
                Perangkat Terhubung
              </span>
              <span className="truncate font-title text-sm font-semibold text-foreground">
                {namaTampil}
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
                data-dot-in
                className="invisible absolute left-1/2 top-0 -ml-1 size-2 rounded-full bg-emerald-500 md:left-0 md:top-1/2 md:-mt-1 md:ml-0"
              />
            </div>

            <span
              data-lock
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border bg-card px-2.5 py-1 text-muted-foreground shadow-sm"
            >
              <LockIcon className="size-3" />
              <span className="font-label text-xs">AES-256</span>
            </span>

            <div className="relative flex-1 self-stretch">
              <span className="absolute inset-y-0 left-1/2 -ml-px w-0.5 bg-foreground/30 md:inset-x-0 md:inset-y-auto md:top-1/2 md:-mt-px md:ml-0 md:h-0.5 md:w-auto" />
              <span
                data-dot-out
                className="invisible absolute left-1/2 top-0 -ml-1 size-2 rounded-full bg-emerald-500 md:left-0 md:top-1/2 md:-mt-1 md:ml-0"
              />
            </div>

            <span
              data-arrow
              className="-mt-1 flex shrink-0 text-foreground/70 md:-ml-1 md:mt-0"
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

        {!tersinkron || !terunduh ? (
          <div className="flex shrink-0 flex-wrap items-center gap-2.5 sm:flex-nowrap">
            {!tersinkron ? (
              <ButtonPrimary
                className="gap-2"
                onClick={sinkronkan}
                type="button"
              >
                <RefreshCwIcon aria-hidden="true" className="size-4" />
                <span className="whitespace-nowrap">Sinkronkan Sekarang</span>
              </ButtonPrimary>
            ) : null}
            {terunduh ? null : (
              <ButtonSecondary
                className="gap-2"
                onClick={() => {
                  markDesktopDownloaded();
                  setTerunduh(true);
                }}
                to="/download"
              >
                <DownloadIcon aria-hidden="true" className="size-4" />
                <span className="whitespace-nowrap">Unduh .exe</span>
              </ButtonSecondary>
            )}
          </div>
        ) : null}
      </div>
    </section>
  );
}
