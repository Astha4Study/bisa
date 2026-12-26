import {
  MegaphoneIcon,
  PercentIcon,
  ReceiptTextIcon,
  SlidersHorizontalIcon,
  WalletIcon,
} from 'lucide-react';
import { useState } from 'react';
import { Switch } from '@/components/ui/switch';
import { isDeviceConnected } from '@/lib/auth';

type Rule = {
  id: string;
  title: string;
  hint: string;
  options: { value: string; label: string }[];
  defaultValue: string;
  /** Ikon kecil di dalam trigger select. */
  icon?: React.ReactElement;
  /** Teks status pengganti select, mis. "Terkunci" untuk read-only. */
  badge?: string;
};

const rules: Rule[] = [
  {
    id: 'diskon',
    title: 'Batas Diskon Kasir',
    hint: 'POS & Audit Agent • Wajib PIN Owner',
    defaultValue: '20',
    icon: <PercentIcon className="size-4 text-muted-foreground" />,
    options: [
      { value: '10', label: '10% / struk' },
      { value: '20', label: '20% / struk' },
      { value: '30', label: '30% / struk' },
      { value: '50', label: '50% / struk' },
    ],
  },
  {
    id: 'po',
    title: 'Batas Nilai PO Pemasok',
    hint: 'Inventory Agent • Wajib PIN Owner',
    defaultValue: '500000',
    icon: <ReceiptTextIcon className="size-4 text-muted-foreground" />,
    options: [
      { value: '250000', label: 'Rp 250.000' },
      { value: '500000', label: 'Rp 500.000' },
      { value: '1000000', label: 'Rp 1.000.000' },
    ],
  },
  {
    id: 'wa',
    title: 'Batas Broadcast WhatsApp',
    hint: 'Sales & WA Agent • Cegah kirim ganda',
    defaultValue: '10',
    icon: <MegaphoneIcon className="size-4 text-muted-foreground" />,
    options: [
      { value: '5', label: '5 kontak' },
      { value: '10', label: '10 kontak' },
      { value: '25', label: '25 kontak' },
    ],
  },
  {
    id: 'readonly',
    title: 'Kunci Mode Read-Only Lokal',
    hint: 'Database Kasir (.db / .xlsx) • Anti ubah/hapus',
    defaultValue: '',
    options: [],
    badge: 'Terkunci',
  },
  {
    id: 'biaya',
    title: 'Alert Biaya Harian (Pay-As-You-Go)',
    hint: 'Notifikasi saja • Tanpa putus layanan',
    defaultValue: '25000',
    icon: <WalletIcon className="size-4 text-muted-foreground" />,
    options: [
      { value: '15000', label: 'Rp 15.000/hr' },
      { value: '25000', label: 'Rp 25.000/hr' },
      { value: '50000', label: 'Rp 50.000/hr' },
    ],
  },
];

export default function GateRulesOtonom() {
  const terhubung = isDeviceConnected();
  const [aktif, setAktif] = useState<Record<string, boolean>>(
    Object.fromEntries(rules.map((rule) => [rule.id, terhubung])),
  );

  // Tanpa desktop terhubung, semua aturan dipaksa nonaktif dan tidak bisa diubah.
  const aktifEfektif = (id: string) => terhubung && aktif[id];

  return (
    <section className="flex flex-col rounded-lg border bg-card px-5 pt-5 pb-1 shadow-sm lg:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
        <div className="flex items-center gap-2">
          <SlidersHorizontalIcon className="size-4 text-foreground" />
          <h2 className="font-title text-base font-semibold tracking-tight text-foreground">
            Aturan Gate &amp; Batas Otonomi
          </h2>
        </div>
        <span className="font-label text-xs text-muted-foreground">
          Berlaku ke seluruh agen
        </span>
      </div>

      <div className="divide-y">
        {rules.map((rule) => (
          <div
            className="flex flex-wrap items-center justify-between gap-4 py-4"
            key={rule.id}
          >
            <div className="flex flex-col gap-0.5">
              <span className="font-title text-sm font-semibold text-foreground">
                {rule.title}
              </span>
              <span className="font-label text-xs text-muted-foreground">
                {rule.hint}
              </span>
            </div>

            <div className="flex items-center gap-3">
              {rule.badge ? (
                <span className="rounded-sm bg-emerald-50 px-2.5 py-1 font-label text-xs text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  {rule.badge}
                </span>
              ) : (
                // Aturan gate diatur lewat GUI desktop, jadi di web hanya ditampilkan.
                <span className="rounded-sm border border-input px-2.5 py-1.5 font-label text-xs tabular-nums text-muted-foreground">
                  {rule.options.find((option) => option.value === rule.defaultValue)
                    ?.label ?? '—'}
                </span>
              )}

              <Switch
                checked={aktifEfektif(rule.id)}
                className="data-checked:bg-blue-600 dark:data-checked:bg-blue-600"
                disabled={!terhubung || Boolean(rule.badge)}
                onCheckedChange={(next) =>
                  setAktif((prev) => ({ ...prev, [rule.id]: next }))
                }
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
