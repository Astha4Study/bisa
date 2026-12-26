import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ChevronRightIcon, DownloadIcon, LockIcon, NetworkIcon, RefreshCwIcon } from "lucide-react";
import { useRef, useState } from "react";
import GerobakFeatures from "@/assets/illustration/gerobak-features.png";
import { ButtonPrimary, ButtonSecondary } from "@/components/pixel-button";
import { hasDownloadedDesktop, isDeviceConnected, markDesktopDownloaded } from "@/lib/auth";

gsap.registerPlugin(useGSAP);

// shortcut: daftar sumber lokal belum dikirim desktop lewat API; isi saat endpoint telemetri tersedia.
const sumberKasir: string[] = [];

export default function DesktopAgentBridge() {
  const ref = useRef<HTMLElement>(null);
  const terhubung = isDeviceConnected();
  const [terunduh, setTerunduh] = useState(hasDownloadedDesktop);

  useGSAP(
    () => {
      const mm = gsap.matchMedia(ref);

      mm.add(
        {
          // horizontal di md ke atas, vertikal di HP
          wide: "(min-width: 48rem)",
          narrow: "(max-width: 47.999rem)",
          reduce: "(prefers-reduced-motion: reduce)",
        },
        (context) => {
          const { wide, reduce } = context.conditions as { wide: boolean; reduce: boolean };
          if (reduce) return;

          // dot selalu berada di dalam jalurnya, tidak pernah melewati ujung
          const from = wide ? { left: "0%", xPercent: 0 } : { top: "0%", yPercent: 0 };
          const to = wide ? { left: "100%", xPercent: -100 } : { top: "100%", yPercent: -100 };
          const move = { ...to, autoAlpha: 1, duration: 0.7, immediateRender: false };

          gsap
            .timeline({ repeat: -1, repeatDelay: 0.3 })
            .fromTo("[data-dot-in]", { ...from, autoAlpha: 1 }, { ...move, ease: "power1.in" })
            .set("[data-dot-in]", { autoAlpha: 0 })
            .to("[data-lock]", { scale: 1.12, duration: 0.18, yoyo: true, repeat: 1, ease: "power2.out" })
            .fromTo("[data-dot-out]", { ...from, autoAlpha: 1 }, { ...move, ease: "power1.out" })
            .set("[data-dot-out]", { autoAlpha: 0 })
            .to("[data-arrow]", { scale: 1.4, duration: 0.15, yoyo: true, repeat: 1 });
        },
      );
    },
    { scope: ref },
  );

  return (
    <section ref={ref} className="overflow-hidden rounded-lg border bg-card shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/40 px-5 py-3 lg:px-6">
        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className={
              terhubung
                ? "inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                : "inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-0.5 text-amber-700 dark:bg-amber-900 dark:text-amber-200"
            }
          >
            <span
              aria-hidden="true"
              className={`size-2 rounded-full ${terhubung ? "animate-pulse bg-emerald-500 motion-reduce:animate-none" : "bg-amber-500"}`}
            />
            <span className="font-label text-xs">
              {terhubung ? "BISA_Desktop_v1.0.2.exe" : "Belum terhubung"}
            </span>
          </span>
          <span className="font-label text-xs text-muted-foreground">
            {terhubung ? "LAPTOP-KASIR-01 • Windows 11 64-bit" : "Hubungkan aplikasi desktop untuk memantau perangkat"}
          </span>
        </div>
        <div className="flex items-center gap-3">
          {terhubung ? (
            <>
              <span className="font-label text-xs tabular-nums text-muted-foreground">Latensi Lokal: 14 ms</span>
              <span className="font-label text-xs tabular-nums text-emerald-700 dark:text-emerald-300">Terakhir sinkron: 2 menit lalu</span>
            </>
          ) : (
            <span className="font-label text-xs text-muted-foreground">Belum ada data sinkronisasi</span>
          )}
        </div>
      </div>

      <div className="flex flex-col justify-between gap-6 p-5 lg:p-6 xl:flex-row xl:items-center">
        <div className="flex min-w-0 flex-1 flex-col items-stretch md:flex-row md:items-center">
          <div className="flex min-w-45 flex-1 items-center gap-3 rounded-md border bg-muted/40 p-3">
            <img alt="Ilustrasi pixel art Gerobak Bakso BISA Desktop" className="size-11 shrink-0 object-contain [image-rendering:pixelated]" height={88} src={GerobakFeatures} width={88} />
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="font-label text-xs text-muted-foreground">Sumber Kasir Lokal</span>
              <span className="truncate font-title text-sm font-semibold text-foreground">
                {sumberKasir.length > 0 ? `${sumberKasir.length} File Read-Only` : "Belum ada sumber"}
              </span>
            </div>
          </div>

          {/* jalur masuk, badge, jalur keluar, panah: berurutan sehingga tidak saling menimpa */}
          <div aria-hidden="true" className="flex h-32 shrink-0 flex-col items-center md:h-8 md:w-56 md:flex-row md:px-1">
            <div className="relative flex-1 self-stretch">
              <span className="absolute inset-y-0 left-1/2 -ml-px w-0.5 bg-foreground/30 md:inset-x-0 md:inset-y-auto md:top-1/2 md:-mt-px md:ml-0 md:h-0.5 md:w-auto" />
              <span data-dot-in className="invisible absolute left-1/2 top-0 -ml-1 size-2 rounded-full bg-emerald-500 md:left-0 md:top-1/2 md:-mt-1 md:ml-0" />
            </div>

            <span data-lock className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border bg-card px-2.5 py-1 text-muted-foreground shadow-sm">
              <LockIcon className="size-3" />
              <span className="font-label text-xs">AES-256</span>
            </span>

            <div className="relative flex-1 self-stretch">
              <span className="absolute inset-y-0 left-1/2 -ml-px w-0.5 bg-foreground/30 md:inset-x-0 md:inset-y-auto md:top-1/2 md:-mt-px md:ml-0 md:h-0.5 md:w-auto" />
              <span data-dot-out className="invisible absolute left-1/2 top-0 -ml-1 size-2 rounded-full bg-emerald-500 md:left-0 md:top-1/2 md:-mt-1 md:ml-0" />
            </div>

            <span data-arrow className="-mt-1 flex shrink-0 text-foreground/70 md:-ml-1 md:mt-0">
              <ChevronRightIcon className="size-4 rotate-90 md:rotate-0" />
            </span>
          </div>

          <div className="flex min-w-45 flex-1 items-center gap-3 rounded-md border bg-muted/40 p-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-sm bg-muted text-muted-foreground">
              <NetworkIcon aria-hidden="true" className="size-5" />
            </div>
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="font-label text-xs text-muted-foreground">Konektor Desktop</span>
              <span className="truncate font-title text-sm font-semibold text-foreground">Tanpa Hak Write</span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2.5 sm:flex-nowrap">
          <ButtonPrimary className="gap-2" type="button">
            <RefreshCwIcon aria-hidden="true" className="size-4" />
            <span className="whitespace-nowrap">Sinkronkan Sekarang</span>
          </ButtonPrimary>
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
      </div>
    </section>
  );
}
