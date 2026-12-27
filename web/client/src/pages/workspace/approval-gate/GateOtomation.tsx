import {
  HandIcon,
  MegaphoneIcon,
  PercentIcon,
  ReceiptTextIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

type Rule = {
  label: string;
  icon: LucideIcon;
  triggered: number;
  conditionLabel: string;
  condition: string;
  action: string;
  actionIcon: LucideIcon;
  actionTone: string;
  footerLabel: string;
  footerValue: string;
  footerTone: string;
};

const rules: Rule[] = [
  {
    label: 'Diskon di Kasir',
    icon: PercentIcon,
    triggered: 1,
    conditionLabel: 'Kalau diskon lebih dari',
    condition: '20% per struk',
    action: 'Transaksi ditahan dulu sampai pemilik memasukkan PIN',
    actionIcon: HandIcon,
    actionTone: 'text-amber-700 dark:text-amber-300',
    footerLabel: 'Sedang berlaku',
    footerValue: 'Struk #TRX-892 (diskon 85%)',
    footerTone: 'text-amber-700 dark:text-amber-300',
  },
  {
    label: 'Belanja ke Pemasok',
    icon: ReceiptTextIcon,
    triggered: 1,
    conditionLabel: 'Kalau nilai belanja lebih dari',
    condition: 'Rp 500.000',
    action: 'Pesanan ditahan dulu sampai pemilik menyetujui',
    actionIcon: HandIcon,
    actionTone: 'text-amber-700 dark:text-amber-300',
    footerLabel: 'Sedang berlaku',
    footerValue: 'Pesanan daging (Rp 2,4 juta)',
    footerTone: 'text-amber-700 dark:text-amber-300',
  },
  {
    label: 'Kirim Pesan Massal (WhatsApp)',
    icon: MegaphoneIcon,
    triggered: 0,
    conditionLabel: 'Kalau dikirim ke lebih dari',
    condition: '10 kontak',
    action: 'Dicek dulu supaya tidak terkirim dua kali',
    actionIcon: ShieldCheckIcon,
    actionTone: 'text-emerald-700 dark:text-emerald-300',
    footerLabel: 'Status hari ini',
    footerValue: 'Aman, tidak ada yang tertahan',
    footerTone: 'text-emerald-700 dark:text-emerald-300',
  },
];

export default function GateOtomation() {
  return (
    <section className="overflow-hidden rounded-lg border bg-card shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/40 px-5 py-4 lg:px-6">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="font-title text-base font-semibold tracking-tight text-foreground">
            Aturan Kapan Transaksi Ditahan
          </h2>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
            <SlidersHorizontalIcon className="size-3" />
            <span className="font-label text-xs tabular-nums">
              {rules.length} Aturan Aktif
            </span>
          </span>
        </div>
        <span className="font-label text-xs text-muted-foreground">
          Hanya bisa dilihat. Ubah lewat aplikasi desktop.
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-3 lg:p-6">
        {rules.map((rule) => (
          <div
            className="flex flex-col justify-between gap-3 rounded-md border bg-muted/30 p-4"
            key={rule.label}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-foreground">
                <rule.icon className="size-3.5 text-foreground" />
                <span className="font-label text-xs">{rule.label}</span>
              </span>
              <span
                className={
                  rule.triggered > 0
                    ? 'rounded-full bg-amber-100 px-2 py-0.5 font-label text-xs tabular-nums text-amber-700 dark:bg-amber-900 dark:text-amber-200'
                    : 'rounded-full bg-emerald-50 px-2 py-0.5 font-label text-xs tabular-nums text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                }
              >
                {rule.triggered > 0
                  ? `${rule.triggered} perlu dicek`
                  : 'Aman'}
              </span>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex flex-col gap-0.5 rounded-sm border bg-card p-3">
                <span className="font-label text-xs text-blue-600">
                  {rule.conditionLabel}
                </span>
                <span className="font-title text-sm font-semibold tabular-nums text-foreground">
                  {rule.condition}
                </span>
              </div>

              <div className="flex items-center gap-2 rounded-sm border bg-card px-3 py-2.5">
                <rule.actionIcon
                  className={`size-3.5 shrink-0 ${rule.actionTone}`}
                />
                <span className="font-sans text-sm text-foreground">
                  {rule.action}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 border-t pt-2.5">
              <span className="font-label text-xs text-muted-foreground">
                {rule.footerLabel}
              </span>
              <span
                className={`font-label text-xs tabular-nums ${rule.footerTone}`}
              >
                {rule.footerValue}
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
