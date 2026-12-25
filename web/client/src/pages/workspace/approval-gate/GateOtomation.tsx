import {
  ArrowRightIcon,
  HandIcon,
  MegaphoneIcon,
  PercentIcon,
  ReceiptTextIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Link } from '@/components/link';

type Rule = {
  label: string;
  icon: LucideIcon;
  triggered: number;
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
    label: 'Diskon Kasir',
    icon: PercentIcon,
    triggered: 1,
    condition: '> 20% per struk',
    action: 'Tahan struk & minta PIN Owner',
    actionIcon: HandIcon,
    actionTone: 'text-amber-700 dark:text-amber-300',
    footerLabel: 'Pemicu aktif',
    footerValue: '#TRX-892 (85%)',
    footerTone: 'text-amber-700 dark:text-amber-300',
  },
  {
    label: 'Draf PO Pemasok',
    icon: ReceiptTextIcon,
    triggered: 1,
    condition: '> Rp 500.000',
    action: 'Tahan pesan WA ke pemasok',
    actionIcon: HandIcon,
    actionTone: 'text-amber-700 dark:text-amber-300',
    footerLabel: 'Pemicu aktif',
    footerValue: 'PO Daging (2,4 jt)',
    footerTone: 'text-amber-700 dark:text-amber-300',
  },
  {
    label: 'Broadcast WA',
    icon: MegaphoneIcon,
    triggered: 0,
    condition: '> 10 kontak',
    action: 'Cegah kirim ganda otomatis',
    actionIcon: ShieldCheckIcon,
    actionTone: 'text-emerald-700 dark:text-emerald-300',
    footerLabel: 'Status hari ini',
    footerValue: 'Aman (0 antrean)',
    footerTone: 'text-emerald-700 dark:text-emerald-300',
  },
];

const conditionLabels: Record<string, string> = {
  'Diskon Kasir': 'JIKA DISKON',
  'Draf PO Pemasok': 'JIKA NILAI PO',
  'Broadcast WA': 'JIKA PENERIMA',
};

export default function GateOtomation() {
  return (
    <section className="overflow-hidden rounded-lg border bg-card shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/40 px-5 py-4 lg:px-6">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="font-title text-base font-semibold tracking-tight text-foreground">
            Ambang Batas Pemicu Gate
          </h2>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
            <SlidersHorizontalIcon className="size-3" />
            <span className="font-label text-xs tabular-nums">
              {rules.length} Batas Aktif
            </span>
          </span>
        </div>
        <Link
          className="inline-flex items-center gap-1 text-blue-600 hover:underline"
          to="/workspace/policy"
        >
          <span className="font-label text-xs">Ubah di Policy</span>
          <ArrowRightIcon className="size-3.5" />
        </Link>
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
                {rule.triggered} Terpicu
              </span>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex flex-col gap-0.5 rounded-sm border bg-card p-3">
                <span className="font-label text-xs text-blue-600">
                  {conditionLabels[rule.label]}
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
