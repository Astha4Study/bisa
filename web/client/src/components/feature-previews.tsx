import gsap from 'gsap';
import { Bot, CircleCheck, ListFilter, ReceiptText } from 'lucide-react';
import type { ReactNode, Ref } from 'react';
import { useLoop } from '@/hooks/use-feature-animations';
import { cn } from '@/lib/utils';

function Panel({
  title,
  status,
  children,
  innerRef,
}: {
  title: string;
  status: string;
  children: ReactNode;
  innerRef: Ref<HTMLDivElement>;
}) {
  return (
    <div
      ref={innerRef}
      aria-hidden="true"
      className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3.5"
    >
      <div className="flex items-center justify-between border-b border-slate-200 pb-2 font-label text-xs text-slate-500">
        <span>{title}</span>
        <span>{status}</span>
      </div>
      {children}
    </div>
  );
}

const row =
  'flex items-center justify-between gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 font-label text-xs text-slate-700';

const tasks = [
  {
    label: '01. Baca 12 faktur kasir',
    Icon: ReceiptText,
    color: 'text-blue-600',
  },
  { label: '02. Filter jatuh tempo', Icon: ListFilter, color: 'text-blue-600' },
  {
    label: '03. Siapkan draf WhatsApp',
    Icon: CircleCheck,
    color: 'text-emerald-600',
  },
];

export function TaskDecompositionPreview() {
  const ref = useLoop((tl) => {
    const rows = gsap.utils.toArray<HTMLElement>('[data-row]', ref.current);
    tl.set(rows, { opacity: 0.4 });
    rows.forEach((el) => {
      tl.to(el, { opacity: 1, x: 6, duration: 0.35, ease: 'power2.out' })
        .fromTo(
          el.querySelector('svg'),
          { scale: 0.6, rotate: -20 },
          { scale: 1, rotate: 0, duration: 0.45, ease: 'back.out(3)' },
          '<',
        )
        .to(el, { x: 0, duration: 0.3 }, '+=0.5');
    });
    tl.to(rows, { opacity: 0.4, duration: 0.4 }, '+=0.6');
  });

  return (
    <Panel innerRef={ref} title="Alur pemecahan tugas" status="Aktif">
      {tasks.map(({ label, Icon, color }) => (
        <div key={label} data-row className={row}>
          {label}
          <Icon className={`size-4 shrink-0 ${color}`} />
        </div>
      ))}
    </Panel>
  );
}

const connectors = [
  { label: 'Kasir / POS', dot: 'bg-emerald-500' },
  { label: 'Stok gudang', dot: 'bg-blue-600' },
  { label: 'WhatsApp API', dot: 'bg-amber-500' },
];

export function ToolCallingPreview() {
  const ref = useLoop((tl) => {
    const q = gsap.utils.selector(ref);
    const route = q('[data-route]')[0] as HTMLElement;
    const packet = q('[data-packet]')[0];
    const trunk = 13; // titik percabangan
    const r = 10; // radius belokan
    const startY = () => route.offsetHeight / 2;

    (q('[data-lane]') as HTMLElement[]).forEach((lane, i) => {
      const box = lane.querySelector<HTMLElement>('[data-row]')!;
      const dot = lane.querySelector('[data-dot]');
      const dir = i - 1; // -1 atas, 0 tengah, 1 bawah
      const targetY = () => lane.offsetTop + lane.offsetHeight / 2;
      const endX = () => trunk - 1 + box.offsetLeft;

      tl.set(packet, {
        x: 0,
        y: startY,
        xPercent: -50,
        yPercent: -50,
        autoAlpha: 1,
        backgroundColor: ['#10b981', '#2563eb', '#f59e0b'][i],
      });

      if (dir === 0) {
        tl.to(packet, { x: endX, duration: 0.7, ease: 'power1.inOut' });
      } else {
        tl.to(packet, { x: trunk, duration: 0.2, ease: 'none' })
          .to(packet, {
            y: () => targetY() - dir * r,
            duration: 0.25,
            ease: 'none',
          })
          .to(packet, { x: trunk + r, duration: 0.15, ease: 'power1.in' })
          .to(packet, { y: targetY, duration: 0.15, ease: 'power1.out' }, '<')
          .to(packet, { x: endX, duration: 0.25, ease: 'none' });
      }

      tl.set(packet, { autoAlpha: 0 })
        .to(box, { scale: 1.05, duration: 0.2, yoyo: true, repeat: 1 })
        .to(dot, { scale: 1.8, duration: 0.2, yoyo: true, repeat: 1 }, '<');
    });
  });

  return (
    <Panel innerRef={ref} title="Sinkronisasi konektor" status="Live API">
      <div className="flex items-center">
        <div className="flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-900 bg-blue-600 px-3 py-2 font-label text-xs text-white">
          <Bot className="size-4" />
          BISA
        </div>

        <div data-route className="relative flex min-w-0 flex-1 items-center">
          <span className="h-0.5 w-3 shrink-0 bg-slate-300" />
          <span
            data-packet
            className="invisible absolute left-0 top-0 z-10 size-2 rounded-full"
          />

          <div className="flex min-w-0 flex-1 flex-col">
            {connectors.map((c, i) => {
              const isTop = i === 0;
              const isBottom = i === connectors.length - 1;

              return (
                <div
                  key={c.label}
                  data-lane
                  className="relative flex items-center py-[3px]"
                >
                  <span
                    className={cn(
                      'absolute left-0 border-l-2 border-slate-300',
                      isTop &&
                        'bottom-0 top-[calc(50%-1px)] w-3 rounded-tl-xl border-t-2',
                      isBottom &&
                        'bottom-[calc(50%-1px)] top-0 w-3 rounded-bl-xl border-b-2',
                      !isTop && !isBottom && 'inset-y-0',
                    )}
                  />
                  <div className="relative h-0.5 w-8 shrink-0">
                    <span
                      className={cn(
                        'absolute inset-y-0 right-0 bg-slate-300',
                        isTop || isBottom ? 'left-3' : 'left-0',
                      )}
                    />
                  </div>
                  <div
                    data-row
                    className={`${row} min-w-0 flex-1 !rounded-full !px-3 !py-1`}
                  >
                    <span className="truncate">{c.label}</span>
                    <span
                      data-dot
                      className={`size-2 shrink-0 rounded-full ${c.dot}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Panel>
  );
}

export function AnomalyPreview() {
  const ref = useLoop((tl) => {
    tl.fromTo(
      '[data-scan]',
      { xPercent: -100 },
      { xPercent: 200, duration: 1.4, ease: 'power1.inOut' },
    )
      .to('[data-alert]', {
        keyframes: { x: [0, -5, 5, -3, 3, 0] },
        duration: 0.45,
      })
      .fromTo(
        '[data-flag]',
        { scale: 0.8 },
        { scale: 1, duration: 0.5, ease: 'elastic.out(1, 0.4)' },
        '<',
      );
  });

  return (
    <Panel innerRef={ref} title="Pemindai transaksi" status="1 anomali">
      <div className="relative overflow-hidden rounded-md border border-slate-200 bg-white p-2.5 font-label text-xs tabular-nums">
        <div
          data-scan
          className="pointer-events-none absolute inset-y-0 left-0 w-1/2 -translate-x-full bg-gradient-to-r from-transparent via-blue-500/15 to-transparent motion-reduce:hidden"
        />
        <div className="mb-1.5 flex justify-between gap-2 text-slate-700">
          <span>#TRX-891 • Normal</span>
          <span className="text-emerald-600">Rp 145.000</span>
        </div>
        <div
          data-alert
          className="flex justify-between gap-2 rounded-md border border-amber-300 bg-amber-50 px-2 py-1.5 text-amber-800"
        >
          <span>#TRX-892 • Diskon 85%</span>
          <span data-flag>Perlu cek</span>
        </div>
      </div>
    </Panel>
  );
}

export function ApprovalGatePreview() {
  const ref = useLoop((tl) => {
    tl.to('[data-approve]', {
      scale: 0.9,
      duration: 0.15,
      delay: 0.8,
      yoyo: true,
      repeat: 1,
    })
      .fromTo(
        '[data-ring]',
        { scale: 1, autoAlpha: 0.8 },
        { scale: 1.5, autoAlpha: 0, duration: 0.6, ease: 'power2.out' },
      )
      .fromTo(
        '[data-done]',
        { y: 6, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 0.35, ease: 'back.out(2)' },
        '<0.1',
      )
      .to('[data-done]', { autoAlpha: 0, duration: 0.3 }, '+=1.2');
  });

  return (
    <Panel innerRef={ref} title="Gerbang persetujuan" status="Owner only">
      <div className="flex items-center justify-between gap-3 rounded-md border border-slate-200 bg-white p-2.5 font-label text-xs">
        <div className="flex min-w-0 flex-col tabular-nums">
          <span className="text-slate-700">Kirim 12 tagihan WA</span>
          <span className="text-slate-500">Total Rp 6.270.000</span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="rounded-md border border-slate-200 px-2.5 py-1 text-slate-500">
            Revisi
          </span>
          <span className="relative">
            <span
              data-ring
              className="invisible absolute inset-0 rounded-md border-2 border-blue-600"
            />
            <span
              data-approve
              className="relative block rounded-md border border-slate-900 bg-blue-600 px-3 py-1 font-medium text-white"
            >
              Setujui
            </span>
          </span>
        </div>
      </div>
      <span
        data-done
        className="invisible self-end font-label text-xs text-emerald-600"
      >
        ✓ 12 tagihan disetujui
      </span>
    </Panel>
  );
}
