import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  Cable,
  Download,
  FileSpreadsheet,
  MessageCircle,
  Package,
  Receipt,
} from 'lucide-react';
import { useRef } from 'react';
import FaviconDark from '@/assets/logo/favicon-darkmode.png';
import { ButtonPrimary } from '@/components/pixel-button';
import { grid } from '@/lib/grid';

gsap.registerPlugin(useGSAP, ScrollTrigger);

const leftConnectors = [
  {
    port: 'Port 01 • SQLite',
    tone: 'bg-blue-500/10 text-blue-700 dark:text-blue-300',
    icon: Receipt,
    title: 'Kasir & Struk POS',
    description: 'Sinkronisasi transaksi harian dan rekap omzet otomatis.',
  },
  {
    port: 'Port 02 • Gudang',
    tone: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    icon: Package,
    title: 'Kartu Stok Bahan',
    description:
      'Peringatan dini saat stok bahan baku mendekati batas minimum.',
  },
];

const rightConnectors = [
  {
    port: 'Port 03 • WA API',
    tone: 'bg-amber-500/10 text-amber-800 dark:text-amber-300',
    icon: MessageCircle,
    title: 'WhatsApp Gateway',
    description: 'Kirim draf tagihan atau promo setelah disetujui Owner.',
  },
  {
    port: 'Port 04 • XLSX',
    tone: 'bg-blue-500/10 text-blue-700 dark:text-blue-300',
    icon: FileSpreadsheet,
    title: 'Ekspor Laporan Excel',
    description: 'Rekap laba rugi mingguan rapi dalam satu klik.',
  },
];

function ConnectorCard({
  connector,
}: {
  connector: (typeof leftConnectors)[number];
}) {
  const Icon = connector.icon;
  return (
    <div
      data-card
      className="flex flex-1 flex-col gap-2 rounded-md border-2 border-slate-900 bg-muted p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={`rounded-sm px-2 py-0.5 font-label text-xs tabular-nums ${connector.tone}`}
        >
          {connector.port}
        </span>
        <Icon className="size-4 shrink-0 text-blue-600" aria-hidden="true" />
      </div>
      <span className="font-title text-sm font-bold text-foreground">
        {connector.title}
      </span>
      <p className="text-pretty font-sans text-xs leading-relaxed text-muted-foreground">
        {connector.description}
      </p>
    </div>
  );
}

function CableArm({ side }: { side: 'left' | 'right' }) {
  const plug = (
    <div
      className={`h-5 w-3 bg-slate-900 ${side === 'left' ? 'rounded-r-sm' : 'rounded-l-sm'}`}
    />
  );
  return (
    <div className="hidden shrink-0 items-center lg:flex" aria-hidden="true">
      {side === 'left' && plug}
      <div className="relative h-2 w-7">
        <svg className="absolute inset-0 size-full">
          <line
            data-dash
            x1="0"
            y1="4"
            x2="28"
            y2="4"
            stroke="#2563eb"
            strokeWidth="2"
            strokeDasharray="4 3"
          />
        </svg>
        <span
          data-packet
          className="invisible absolute left-0 top-0 -ml-1 size-2 rounded-full bg-blue-600"
        />
      </div>
      {side === 'right' && plug}
    </div>
  );
}

export default function IntegrationSection() {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia(ref);
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const q = gsap.utils.selector(ref);

        gsap
          .timeline({
            defaults: { duration: 0.7, ease: 'power3.out' },
            scrollTrigger: {
              trigger: ref.current,
              start: 'top 75%',
              once: true,
            },
          })
          .from(q('[data-hub]'), {
            scale: 0.85,
            autoAlpha: 0,
            ease: 'back.out(1.7)',
          })
          .from(
            q('[data-side="left"]'),
            { x: -48, autoAlpha: 0, stagger: 0.12 },
            '-=0.35',
          )
          .from(
            q('[data-side="right"]'),
            { x: 48, autoAlpha: 0, stagger: 0.12 },
            '<',
          );

        // garis putus-putus mengalir
        gsap.to(q('[data-dash]'), {
          strokeDashoffset: -14,
          duration: 0.8,
          ease: 'none',
          repeat: -1,
        });

        const loop = gsap.timeline({
          repeat: -1,
          repeatDelay: 0.6,
          scrollTrigger: {
            trigger: ref.current,
            start: 'top 60%',
            end: 'bottom 20%',
            toggleActions: 'play pause resume pause',
          },
        });

        q('[data-row]').forEach((row, i) => {
          const incoming = i < 2; // port 1-2 masuk ke hub, port 3-4 keluar dari hub
          const packet = row.querySelector('[data-packet]');
          const card = row.querySelector('[data-card]');
          const led = q('[data-led]')[i];

          const travel = () =>
            loop
              .fromTo(
                packet,
                { left: '0%', autoAlpha: 1 },
                {
                  left: '100%',
                  duration: 0.5,
                  ease: 'none',
                  immediateRender: false,
                },
              )
              .set(packet, { autoAlpha: 0 });
          const flashCard = () =>
            loop.to(card, {
              scale: 1.04,
              duration: 0.2,
              yoyo: true,
              repeat: 1,
            });
          const flashHub = () =>
            loop
              .to(led, { scale: 1.25, duration: 0.2, yoyo: true, repeat: 1 })
              .to(
                q('[data-logo]'),
                {
                  scale: 1.15,
                  rotation: incoming ? -8 : 8,
                  duration: 0.2,
                  yoyo: true,
                  repeat: 1,
                },
                '<',
              );

          if (incoming) {
            flashCard();
            travel();
            flashHub();
          } else {
            flashHub();
            travel();
            flashCard();
          }
        });
      });
    },
    { scope: ref },
  );

  return (
    <section
      ref={ref}
      style={grid}
      className="scroll-mt-16 overflow-hidden bg-background pb-20"
    >
      <div className="mx-auto max-w-6xl px-5 lg:px-6">
        <div className="flex flex-col gap-8 rounded-lg border border-border bg-card p-6 shadow-sm lg:p-8">
          <div className="flex flex-col justify-between gap-4 border-b border-border pb-5 md:flex-row md:items-center">
            <div className="flex flex-col gap-1">
              <div className="inline-flex items-center gap-2">
                <Cable
                  className="size-4 shrink-0 text-blue-600"
                  aria-hidden="true"
                />
                <span className="font-label text-sm text-blue-600">
                  Konektor Siap Pakai
                </span>
              </div>
              <h2 className="font-title text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                Terhubung dengan Perangkat UMKM Anda
              </h2>
            </div>
            <ButtonPrimary
              to="/"
              hash="unduh"
              className="shrink-0 gap-2 self-start md:self-auto"
            >
              <Download className="size-4 shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap">Unduh BISA Desktop</span>
            </ButtonPrimary>
          </div>

          <div className="grid grid-cols-1 items-center gap-4 lg:grid-cols-12 lg:gap-0">
            <div className="flex flex-col gap-4 lg:col-span-4">
              {leftConnectors.map((connector) => (
                <div
                  key={connector.port}
                  data-row
                  data-side="left"
                  className="flex items-center"
                >
                  <ConnectorCard connector={connector} />
                  <CableArm side="left" />
                </div>
              ))}
            </div>

            <div
              className="flex justify-center py-1 lg:hidden"
              aria-hidden="true"
            >
              <div className="h-6 border-l-2 border-dashed border-blue-600" />
            </div>

            <div className="flex flex-col items-center justify-center lg:col-span-4">
              <div
                data-hub
                className="flex w-full flex-col items-center gap-4 rounded-lg border-2 border-slate-900 bg-slate-900 p-6 text-center text-white shadow-[3px_3px_0_#0f172a]"
              >
                <div
                  data-logo
                  className="flex size-12 items-center justify-center rounded-sm border-2 border-white bg-blue-600"
                  aria-hidden="true"
                >
                  <img
                    src={FaviconDark}
                    alt=""
                    width={32}
                    height={32}
                    className="size-8 object-contain [image-rendering:pixelated]"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <span className="font-label text-xs tracking-wider text-amber-400">
                    Central Connector Hub
                  </span>
                  <h3 className="font-title text-lg font-bold text-white">
                    BISA Desktop Core
                  </h3>
                  <p className="text-pretty font-sans text-xs leading-relaxed text-slate-400">
                    Menjembatani data lokal toko dengan agen AI secara aman dan
                    terenkripsi.
                  </p>
                </div>
                <div className="grid w-full grid-cols-4 gap-2 border-t border-white/20 pt-3">
                  {['P1', 'P2', 'P3', 'P4'].map((port) => (
                    <div
                      key={port}
                      data-led
                      className="flex flex-col items-center gap-1 rounded-sm bg-white/10 p-1.5"
                    >
                      <span
                        className="size-2 rounded-full bg-emerald-400"
                        aria-hidden="true"
                      />
                      <span className="font-label text-xs tabular-nums text-white">
                        {port}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div
              className="flex justify-center py-1 lg:hidden"
              aria-hidden="true"
            >
              <div className="h-6 border-l-2 border-dashed border-blue-600" />
            </div>

            <div className="flex flex-col gap-4 lg:col-span-4">
              {rightConnectors.map((connector) => (
                <div
                  key={connector.port}
                  data-row
                  data-side="right"
                  className="flex items-center"
                >
                  <CableArm side="right" />
                  <ConnectorCard connector={connector} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
