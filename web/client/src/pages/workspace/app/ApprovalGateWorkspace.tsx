import {
  ArrowRightIcon,
  LockIcon,
  ShieldCheckIcon,
  TimerIcon,
} from 'lucide-react';
import ApprovalIllustration from '@/assets/illustration/approval-illustration.png';
import { ButtonPrimary } from '@/components/pixel-button';
import { getSession } from '@/lib/auth';
import { cn } from '@/lib/utils';
import {
  hitungTertunda,
  tiketAwal,
  tiketTerbaru,
  toneStatus,
} from '@/pages/workspace/approval-gate/approval-gate-data';

export default function ApprovalGateWorkspace() {
  const ownerName = getSession()?.user.name || 'Owner';
  // Ringkasan saja: 2 tiket terbaru, keputusan diambil di halaman Approval Gate.
  const terbaru = tiketTerbaru(tiketAwal, 2);
  const tertunda = hitungTertunda(tiketAwal);

  return (
    <section className="flex flex-col gap-4 rounded-lg border bg-card p-5 shadow-sm lg:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-14 w-24 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted/40">
            <img
              alt="Ilustrasi pixel art Approval Gate Owner"
              className="size-full object-contain [image-rendering:pixelated]"
              height={678}
              src={ApprovalIllustration}
              width={1568}
            />
          </div>
          <div className="flex flex-col gap-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-title text-base font-semibold tracking-tight text-foreground">
                Approval Gate Owner
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                <LockIcon aria-hidden="true" className="size-3" />
                <span className="font-label text-xs">PIN Aktif</span>
              </span>
            </div>
            <span className="font-sans text-sm text-muted-foreground">
              Aksi berisiko otomatis ditahan sampai {ownerName} menyetujui.
            </span>
          </div>
        </div>

        <span className="rounded-full bg-amber-100 px-3 py-1 font-label text-xs tabular-nums text-amber-700 dark:bg-amber-900 dark:text-amber-200">
          {tertunda} Tertunda
        </span>
      </div>

      <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-2">
        {terbaru.map((tiket) => (
          <div
            className="flex flex-col justify-between overflow-hidden rounded-md border bg-card"
            key={tiket.id}
          >
            <div>
              <div
                className={cn(
                  'flex items-center justify-between gap-2 border-b px-4 py-2',
                  toneStatus(tiket.status),
                )}
              >
                <span className="inline-flex items-center gap-1.5">
                  <TimerIcon aria-hidden="true" className="size-3.5" />
                  <span className="font-label text-xs">{tiket.agent}</span>
                </span>
                <span className="font-label text-xs tabular-nums">
                  {tiket.time}
                </span>
              </div>

              <div className="flex flex-col gap-3 p-4">
                <div className="flex flex-col gap-1">
                  <span className="font-label text-xs text-muted-foreground">
                    {tiket.trigger}
                  </span>
                  <h3 className="font-title text-sm font-semibold text-foreground">
                    {tiket.title}
                  </h3>
                </div>

                <div className="grid grid-cols-2 gap-3 rounded-sm border bg-muted/40 p-3">
                  <div className="flex flex-col gap-0.5">
                    <span className="font-label text-xs text-muted-foreground">
                      {tiket.primary.label}
                    </span>
                    <span className="font-sans text-sm font-medium tabular-nums text-foreground">
                      {tiket.primary.value}
                    </span>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="font-label text-xs text-muted-foreground">
                      {tiket.secondary.label}
                    </span>
                    <span className="font-sans text-sm text-foreground">
                      {tiket.secondary.value}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t bg-muted/20 px-4 py-3">
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <LockIcon aria-hidden="true" className="size-3.5" />
                <span className="font-label text-xs">Otorisasi PIN Owner</span>
              </span>
              <ButtonPrimary
                aria-label={`Buka Approval Gate untuk tiket ${tiket.title}`}
                className="gap-1.5"
                to="/workspace/approval-gate"
              >
                <ShieldCheckIcon aria-hidden="true" className="size-3.5" />
                <span className="whitespace-nowrap">Buka Approval Gate</span>
                <ArrowRightIcon aria-hidden="true" className="size-3.5" />
              </ButtonPrimary>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
