import {
  ChevronRightIcon,
  HandIcon,
  LockIcon,
  ShieldCheckIcon,
  TimerIcon,
  XIcon,
} from 'lucide-react';
import ApprovalIllustration from '@/assets/illustration/approval-illustration.png';
import { ButtonPrimary, ButtonSecondary } from '@/components/pixel-button';

const tickets = [
  {
    agent: 'POS & Audit Agent',
    time: '16:15 WIB • 890 tok',
    trigger: 'Pemicu Gate: Diskon Manual > 20%',
    title: 'Anomali diskon manual 85% pada struk #TRX-892',
    primary: { label: 'Dampak Finansial', value: 'Selisih Rp 127.500' },
    secondary: { label: 'Sumber Shift', value: 'Kasir: Rina (Malam)' },
  },
  {
    agent: 'Inventory Agent',
    time: '14:20 WIB • 1,150 tok',
    trigger: 'Pemicu Gate: Nilai PO > Rp 500.000',
    title: 'Ajukan draf PO restock daging sapi (+20 kg) ke Pemasok',
    primary: { label: 'Estimasi Nilai PO', value: 'Rp 2.400.000' },
    secondary: { label: 'Status Gudang', value: 'Sisa 3 kg (+20 kg)' },
  },
];

const steps = [
  { label: '1. Draf Agen AI', icon: null, highlighted: false },
  { label: '2. Ditahan di Approval Gate', icon: HandIcon, highlighted: true },
  {
    label: '3. Keputusan PIN Owner',
    icon: ShieldCheckIcon,
    highlighted: false,
  },
];

export default function ApprovalGate() {
  return (
    <section className="overflow-hidden rounded-lg border bg-card shadow-sm">
      <div className="flex flex-col justify-between gap-4 border-b bg-muted/40 px-5 py-5 lg:flex-row lg:items-center lg:px-6">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-24 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted/40">
            <img
              alt="Ilustrasi pixel Owner memvalidasi Approval Gate"
              className="size-full object-contain [image-rendering:pixelated]"
              height={678}
              src={ApprovalIllustration}
              width={1568}
            />
          </div>
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-title text-base font-semibold tracking-tight text-foreground">
                Gerbang Otorisasi PIN Owner
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                <LockIcon className="size-3" />
                <span className="font-label text-xs">Gate Aktif</span>
              </span>
            </div>
            <p className="max-w-xl font-sans text-sm text-muted-foreground">
              Agen AI berhenti otomatis di gerbang ini saat aksi menyentuh
              ambang batas finansial atau komunikasi massal.
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-3 lg:flex-nowrap">
          <div className="flex items-center gap-2.5 rounded-md border bg-card px-3 py-2">
            <div className="flex flex-col">
              <span className="font-label text-xs text-muted-foreground">
                PIN Sesi Owner
              </span>
              <span className="font-label text-xs text-foreground">
                Pak Budi • Siap Validasi
              </span>
            </div>
            <div className="flex items-center gap-1 border-l pl-2">
              {[0, 1, 2, 3].map((dot) => (
                <span className="size-2.5 rounded-full bg-blue-600" key={dot} />
              ))}
            </div>
          </div>

          <span className="rounded-full bg-amber-100 px-3 py-1.5 font-label text-xs tabular-nums text-amber-700 dark:bg-amber-900 dark:text-amber-200">
            2 Tertunda
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b bg-card px-5 py-2.5 sm:gap-3 lg:px-6">
        {steps.map((step, index) => (
          <div className="flex items-center gap-2 sm:gap-3" key={step.label}>
            {index > 0 && (
              <ChevronRightIcon className="size-3.5 text-muted-foreground" />
            )}
            <span
              className={
                step.highlighted
                  ? 'inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-0.5 text-amber-700 dark:bg-amber-900 dark:text-amber-200'
                  : 'inline-flex items-center gap-1.5 text-muted-foreground'
              }
            >
              {step.icon && <step.icon className="size-3.5" />}
              <span className="font-label text-xs">{step.label}</span>
            </span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 p-5 lg:grid-cols-2 lg:p-6">
        {tickets.map((ticket) => (
          <div
            className="flex flex-col justify-between overflow-hidden rounded-md border bg-card"
            key={ticket.title}
          >
            <div>
              <div className="flex items-center justify-between gap-2 border-b bg-amber-100 px-4 py-2 text-amber-700 dark:bg-amber-900 dark:text-amber-200">
                <span className="inline-flex items-center gap-1.5">
                  <TimerIcon className="size-3.5" />
                  <span className="font-label text-xs">
                    DITAHAN • {ticket.agent}
                  </span>
                </span>
                <span className="font-label text-xs tabular-nums">
                  {ticket.time}
                </span>
              </div>

              <div className="flex flex-col gap-3 p-4">
                <div className="flex flex-col gap-1">
                  <span className="font-label text-xs text-muted-foreground">
                    {ticket.trigger}
                  </span>
                  <h3 className="font-title text-sm font-semibold text-foreground">
                    {ticket.title}
                  </h3>
                </div>

                <div className="grid grid-cols-2 gap-3 rounded-sm border bg-muted/40 p-3">
                  <div className="flex flex-col gap-0.5">
                    <span className="font-label text-xs text-muted-foreground">
                      {ticket.primary.label}
                    </span>
                    <span className="font-sans text-sm font-medium tabular-nums text-foreground">
                      {ticket.primary.value}
                    </span>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="font-label text-xs text-muted-foreground">
                      {ticket.secondary.label}
                    </span>
                    <span className="font-sans text-sm text-foreground">
                      {ticket.secondary.value}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 border-t bg-muted/20 px-4 py-3">
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <LockIcon className="size-3.5" />
                <span className="font-label text-xs">Otorisasi PIN Owner</span>
              </span>
              <div className="flex items-center gap-2">
                <ButtonSecondary type="button">
                  <XIcon className="size-3.5" />
                  Tolak
                </ButtonSecondary>
                <ButtonPrimary type="button">
                  <ShieldCheckIcon className="size-3.5" />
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
