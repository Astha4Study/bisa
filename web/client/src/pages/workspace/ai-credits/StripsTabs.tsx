import { CreditCardIcon, TableIcon } from 'lucide-react';
import { useState } from 'react';
import PaymentTabs from '@/pages/workspace/ai-credits/PaymentTabs';
import PriceAgent from '@/pages/workspace/ai-credits/PriceAgent';
import { cn } from '@/lib/utils';

const ringkasan = [
  {
    label: 'Saldo Token Aktif',
    badge: 'Aktif',
    badgeClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
    value: 'Rp 151.800',
    note: 'Setara ~19,7 Juta token campuran Flash',
  },
  {
    label: 'Sistem Tagihan',
    badge: 'Pay-As-You-Go',
    badgeClass: 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
    value: 'Tanpa Langganan',
    note: 'Bayar sesuai pemakaian, saldo tak hangus',
  },
  {
    label: 'Pemakaian 7 Hari',
    badge: 'Otomatis',
    badgeClass: 'bg-muted text-muted-foreground',
    value: 'Rp 48.200',
    note: '320K token • 1.284 tugas agen',
  },
];

const tabs = [
  { value: 'topup', label: 'Beli Token', icon: CreditCardIcon },
  { value: 'tarif', label: 'Tarif GLM & DeepSeek', icon: TableIcon },
] as const;

type TabValue = (typeof tabs)[number]['value'];

export default function StripsTabs() {
  const [tab, setTab] = useState<TabValue>('topup');

  return (
    <section className="flex flex-col gap-4">
      <div className="overflow-hidden rounded-lg border bg-card shadow-sm">
        <div className="grid grid-cols-1 divide-y md:grid-cols-3 md:divide-x md:divide-y-0">
          {ringkasan.map((item) => (
            <div
              className="flex flex-col justify-between gap-1 p-4"
              key={item.label}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-xs text-muted-foreground">
                  {item.label}
                </span>
                <span
                  className={cn(
                    'rounded-full px-2 py-0.5 font-label text-xs',
                    item.badgeClass,
                  )}
                >
                  {item.badge}
                </span>
              </div>
              <span className="font-title text-xl font-semibold tabular-nums text-foreground">
                {item.value}
              </span>
              <span className="font-label text-xs tabular-nums text-muted-foreground">
                {item.note}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          aria-label="Menu beli token"
          className="inline-flex w-full flex-wrap items-center gap-1 rounded-md border bg-card p-1 shadow-sm sm:w-auto"
          role="tablist"
        >
          {tabs.map((item) => (
            <button
              aria-selected={tab === item.value}
              className={cn(
                'inline-flex flex-1 items-center justify-center gap-1.5 rounded-sm px-3 py-2 font-label text-xs whitespace-nowrap transition-colors sm:flex-initial sm:px-4',
                tab === item.value
                  ? 'bg-blue-600 text-white'
                  : 'text-muted-foreground hover:text-foreground',
              )}
              key={item.value}
              onClick={() => setTab(item.value)}
              role="tab"
              type="button"
            >
              <item.icon className="size-4 shrink-0" />
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'topup' ? <PaymentTabs /> : <PriceAgent />}
    </section>
  );
}
