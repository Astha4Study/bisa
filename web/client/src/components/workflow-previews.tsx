import gsap from 'gsap';
import {
  ArrowUp,
  BrainCircuit,
  Check,
  MessageCircle,
  MousePointer2,
  Package,
  Plus,
  ReceiptText,
  Store,
} from 'lucide-react';
import type { ReactNode, RefObject } from 'react';
import { useStepAnimation } from '@/hooks/use-step-animation';

function Stage({
  innerRef,
  label,
  status,
  children,
}: {
  innerRef: RefObject<HTMLDivElement | null>;
  label: string;
  status: string;
  children: ReactNode;
}) {
  return (
    <div
      ref={innerRef}
      className="flex min-h-64 flex-col gap-3 rounded-2xl border border-border bg-muted p-3 sm:p-5 lg:col-span-6"
    >
      <div className="flex items-center justify-between gap-2 font-label text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="text-blue-600">{status}</span>
      </div>
      <div className="flex flex-1 flex-col justify-center gap-3">
        {children}
      </div>
    </div>
  );
}

const card = 'rounded-xl border border-border bg-card shadow-sm';
const prompt =
  'Rekap faktur jatuh tempo minggu ini dan siapkan pengingat WhatsApp yang sopan.';

export function PromptPreview() {
  const ref = useStepAnimation((tl) => {
    tl.from('[data-composer]', { y: 16, autoAlpha: 0 })
      .from('[data-word]', { autoAlpha: 0, duration: 0.05, stagger: 0.12 })
      .to(
        '[data-send]',
        { scale: 0.85, duration: 0.15, yoyo: true, repeat: 1 },
        '+=0.3',
      )
      .from('[data-chip]', {
        y: 10,
        autoAlpha: 0,
        stagger: 0.15,
        ease: 'back.out(2)',
      });
  });

  return (
    <Stage innerRef={ref} label="Prompt pemilik usaha" status="Siap diproses">
      <div
        data-composer
        className={`${card} flex flex-col gap-3 rounded-3xl p-3`}
      >
        <p className="min-h-16 px-1 pt-1 font-sans text-sm leading-relaxed text-foreground">
          {prompt.split(' ').map((word, i) => (
            <span key={i} data-word>
              {word}{' '}
            </span>
          ))}
        </p>
        <div aria-hidden="true" className="flex items-center justify-between">
          <span className="flex size-8 items-center justify-center rounded-lg border border-border text-muted-foreground">
            <Plus className="size-4" />
          </span>
          <span
            data-send
            className="flex size-8 items-center justify-center rounded-lg bg-blue-600 text-white"
          >
            <ArrowUp className="size-4" />
          </span>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {['Faktur jatuh tempo', 'Minggu ini', 'Pengingat WhatsApp'].map(
          (chip) => (
            <span
              key={chip}
              data-chip
              className="rounded-full bg-blue-500/10 px-3 py-1 font-label text-xs text-blue-700"
            >
              {chip}
            </span>
          ),
        )}
      </div>
    </Stage>
  );
}

export function PlannerPreview() {
  const ref = useStepAnimation((tl) => {
    const count = gsap.utils.toArray<HTMLElement>('[data-count]')[0];
    const value = { n: 0 };

    tl.from('[data-source]', { x: -16, autoAlpha: 0, stagger: 0.15 })
      .set('[data-in]', {
        autoAlpha: 1,
        left: '0%',
        top: (i: number) => (i ? '87.5%' : '12.5%'),
      })
      .to('[data-in]', { left: '50%', duration: 0.45, ease: 'none' })
      .to('[data-in]', { top: '50%', duration: 0.35, ease: 'none' })
      .to('[data-in]', { left: '100%', duration: 0.4, ease: 'none' })
      .set('[data-in]', { autoAlpha: 0 })
      .to('[data-ring]', {
        rotation: '+=360',
        duration: 1.2,
        ease: 'power1.inOut',
      })
      .to(
        '[data-core]',
        { scale: 1.1, duration: 0.3, yoyo: true, repeat: 3 },
        '<',
      )
      .from('[data-line]', {
        scaleX: 0,
        autoAlpha: 0,
        transformOrigin: 'left center',
        duration: 0.35,
      })
      .fromTo(
        '[data-result]',
        { left: '0%', autoAlpha: 1 },
        { left: '100%', duration: 0.5, ease: 'none', immediateRender: false },
      )
      .set('[data-result]', { autoAlpha: 0 })
      .from('[data-draft]', { autoAlpha: 0, duration: 0.2 })
      .from('[data-sheet]', {
        x: -24,
        scale: 0.5,
        autoAlpha: 0,
        stagger: 0.15,
        ease: 'back.out(1.7)',
      })
      .fromTo(
        value,
        { n: 0 },
        {
          n: 12,
          duration: 0.9,
          ease: 'power1.out',
          onUpdate: () => {
            count.textContent = String(Math.round(value.n));
          },
        },
        '<',
      )
      .from('[data-ready]', { scale: 0, ease: 'back.out(3)' });
  });

  const dot = 'invisible absolute -ml-1 -mt-1 size-2 rounded-full';
  const sheet =
    'absolute inset-0 flex flex-col gap-1.5 rounded-lg border border-emerald-600/40 bg-card p-2 shadow-sm';

  return (
    <Stage innerRef={ref} label="Orkestrasi agen" status="12/12 draf siap">
      <div aria-hidden="true" className="flex h-32 items-center">
        <div className="flex h-full shrink-0 flex-col justify-between">
          {[
            { name: 'POS', Icon: Store },
            { name: 'Stok', Icon: Package },
          ].map(({ name, Icon }) => (
            <span
              key={name}
              data-source
              className={`${card} flex h-8 w-16 items-center justify-center gap-1.5 font-label text-xs text-foreground`}
            >
              <Icon className="size-4 text-blue-600" />
              {name}
            </span>
          ))}
        </div>

        {/* jalur masuk: menempel dari sumber sampai AI */}
        <div className="relative h-full min-w-6 flex-1">
          <span className="absolute left-0 top-[12.5%] h-[37.5%] w-1/2 rounded-tr-xl border-r-2 border-t-2 border-border" />
          <span className="absolute bottom-[12.5%] left-0 h-[37.5%] w-1/2 rounded-br-xl border-b-2 border-r-2 border-border" />
          <span className="absolute left-1/2 right-0 top-1/2 -mt-px h-0.5 bg-border" />
          <span data-in className={`${dot} bg-blue-600`} />
          <span data-in className={`${dot} bg-amber-500`} />
        </div>

        <div className="relative z-10 shrink-0">
          <span className="absolute -inset-2 rounded-full bg-card" />
          <span
            data-ring
            className="absolute -inset-2 rounded-full border-2 border-dashed border-blue-300"
          />
          <span
            data-core
            className="relative flex size-14 items-center justify-center rounded-full bg-blue-600 text-white shadow-lg"
          >
            <BrainCircuit className="size-7" />
          </span>
        </div>

        <div className="relative z-0 -ml-4 h-0.5 min-w-10 flex-1">
          <span data-line className="absolute inset-0 bg-border" />
          <span data-result className={`${dot} top-1/2 bg-emerald-500`} />
        </div>

        <div data-draft className="flex shrink-0 flex-col items-center gap-2">
          <div className="relative h-16 w-12">
            {['-rotate-12', '-rotate-6', 'rotate-0'].map((tilt) => (
              <div
                key={tilt}
                data-sheet
                className={`${sheet} ${tilt} origin-bottom`}
              >
                <ReceiptText className="size-4 text-emerald-600" />
                <span className="h-1 w-full rounded-full bg-muted" />
                <span className="h-1 w-2/3 rounded-full bg-muted" />
              </div>
            ))}
            <span
              data-ready
              className="absolute -right-2 -top-2 flex size-5 items-center justify-center rounded-full bg-emerald-500 text-white"
            >
              <Check className="size-3" />
            </span>
          </div>
          <span className="font-label text-xs tabular-nums text-emerald-700">
            <span data-count>12</span> draf
          </span>
        </div>
      </div>
    </Stage>
  );
}

export function ApprovalPreview() {
  const ref = useStepAnimation((tl) => {
    tl.from('[data-msg]', { x: 24, autoAlpha: 0, stagger: 0.15 })
      .fromTo(
        '[data-cursor]',
        { x: 70, y: 40, autoAlpha: 0 },
        { x: 0, y: 0, autoAlpha: 1, duration: 0.9, ease: 'power2.inOut' },
        '+=0.3',
      )
      .to(['[data-cursor]', '[data-approve]'], {
        scale: 0.88,
        duration: 0.15,
        yoyo: true,
        repeat: 1,
      })
      .from('[data-stamp]', {
        scale: 2,
        rotation: -25,
        autoAlpha: 0,
        ease: 'back.out(2)',
      })
      .to('[data-cursor]', { autoAlpha: 0, duration: 0.2 }, '<');
  });

  return (
    <Stage innerRef={ref} label="Menunggu validasi" status="Owner only">
      <div className="relative flex flex-col gap-2">
        {['Toko Sari', 'Warung Bu Tini', 'Depot Makmur'].map((name) => (
          <div
            key={name}
            data-msg
            className={`${card} flex items-center gap-2 px-3 py-2 font-label text-xs`}
          >
            <MessageCircle className="size-4 shrink-0 text-emerald-600" />
            <span className="flex-1 truncate text-foreground">{name}</span>
            <span className="text-muted-foreground">Draf tagihan</span>
          </div>
        ))}
        <span
          data-stamp
          className="absolute right-4 top-1/2 -mt-4 -rotate-6 rounded-lg border-2 border-emerald-600 bg-card px-3 py-1 font-label text-sm font-bold text-emerald-700"
        >
          ✓ Disetujui
        </span>
      </div>
      <p className="font-sans text-sm text-muted-foreground tabular-nums">
        12 pesan • Total Rp 6.270.000
      </p>
      <div aria-hidden="true" className="flex gap-2 font-label text-xs">
        <span className="relative">
          <span
            data-approve
            className="block rounded-lg border border-slate-900 bg-blue-600 px-4 py-1.5 text-white"
          >
            Setujui
          </span>
          <MousePointer2
            data-cursor
            className="invisible absolute -bottom-2 right-1 size-5 fill-white text-foreground"
          />
        </span>
        <span className="rounded-lg border border-border bg-card px-4 py-1.5 text-muted-foreground">
          Revisi
        </span>
        <span className="rounded-lg border border-border bg-card px-4 py-1.5 text-muted-foreground">
          Tolak
        </span>
      </div>
    </Stage>
  );
}

const logs = [
  '19:40 • Disetujui oleh owner',
  '19:41 • Dikirim via WhatsApp API',
  '19:42 • 12/12 tagihan terkirim',
];

export function AuditPreview() {
  const ref = useStepAnimation((tl) => {
    tl.from('[data-bar]', {
      scaleX: 0,
      transformOrigin: 'left',
      duration: 1.8,
      ease: 'power1.inOut',
    })
      .from('[data-log]', { y: 12, autoAlpha: 0, stagger: 0.5 }, 0)
      .from(
        '[data-check]',
        { scale: 0, stagger: 0.5, ease: 'back.out(3)' },
        0.25,
      );
  });

  return (
    <Stage innerRef={ref} label="Audit log terbaru" status="RBAC terverifikasi">
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div data-bar className="h-full rounded-full bg-emerald-500" />
      </div>
      <ol className="flex flex-col gap-2">
        {logs.map((log) => (
          <li
            key={log}
            data-log
            className={`${card} flex items-center gap-2.5 px-3 py-2.5 font-label text-xs text-foreground tabular-nums`}
          >
            <span
              data-check
              className="flex size-5 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white"
            >
              <Check className="size-3" />
            </span>
            {log}
          </li>
        ))}
      </ol>
    </Stage>
  );
}
