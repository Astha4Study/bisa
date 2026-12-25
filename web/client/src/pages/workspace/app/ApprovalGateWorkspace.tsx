import { CheckIcon, LockIcon } from 'lucide-react';
import ApprovalIllustration from '@/assets/illustration/approval-illustration.png';
import { ButtonPrimary, ButtonSecondary } from '@/components/pixel-button';
import { getSession } from '@/lib/auth';

const tickets = [
  {
    agent: 'POS & Audit Agent',
    time: '16:15 WIB • 890 tok',
    title: 'Anomali diskon manual 85% pada struk #TRX-892',
    impact: 'Dampak: Selisih Rp 127.500 di kasir shift malam',
  },
  {
    agent: 'Inventory Agent',
    time: '14:20 WIB • 1,150 tok',
    title: 'Ajukan draf PO restock daging sapi (+20 kg) ke Pemasok',
    impact: 'Estimasi nilai PO: Rp 2.400.000 • Stok sisa 3 kg',
  },
];

export default function ApprovalGateWorkspace() {
  const ownerName = getSession()?.user.name || 'Owner';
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
          2 Tertunda
        </span>
      </div>

      <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-2">
        {tickets.map((ticket) => (
          <div
            className="flex h-full flex-col justify-between gap-4 rounded-md border bg-muted/40 p-4"
            key={ticket.title}
          >
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-sm bg-amber-100 px-2 py-0.5 font-label text-xs text-amber-700 dark:bg-amber-900 dark:text-amber-200">
                  {ticket.agent}
                </span>
                <span className="font-label text-xs tabular-nums text-muted-foreground">
                  {ticket.time}
                </span>
              </div>
              <span className="font-title text-sm font-semibold text-foreground">
                {ticket.title}
              </span>
              <span className="font-sans text-sm tabular-nums text-muted-foreground">
                {ticket.impact}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 border-t pt-3">
              <span className="font-label text-xs text-muted-foreground">
                Butuh PIN Owner
              </span>
              <div className="flex items-center gap-2">
                <ButtonSecondary type="button">Tahan</ButtonSecondary>
                <ButtonPrimary type="button">
                  <CheckIcon aria-hidden="true" className="size-3.5" />
                  Setujui
                </ButtonPrimary>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
