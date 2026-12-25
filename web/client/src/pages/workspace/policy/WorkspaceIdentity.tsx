import {
  BadgeCheckIcon,
  BotIcon,
  LaptopIcon,
  ShieldCheckIcon,
} from 'lucide-react';
import GerobakFeatures from '@/assets/illustration/gerobak-features.png';
import PerisaiIllustration from '@/assets/illustration/perisai-illustration.png';

const info = [
  {
    label: 'Perangkat:',
    value: 'LAPTOP-KASIR-01',
    icon: LaptopIcon,
    iconClass: 'text-foreground',
  },
  {
    label: 'Enkripsi:',
    value: 'Lokal AES-256',
    icon: ShieldCheckIcon,
    iconClass: 'text-emerald-700 dark:text-emerald-300',
  },
  {
    label: 'Agen:',
    value: '3 Aktif • Pay-As-You-Go',
    icon: BotIcon,
    iconClass: 'text-amber-700 dark:text-amber-300',
  },
];

export default function WorkspaceIdentity() {
  return (
    <section className="overflow-hidden rounded-lg border bg-card shadow-sm">
      <div className="flex flex-col justify-between gap-5 p-5 md:flex-row md:items-center lg:p-6">
        <div className="flex min-w-0 items-start gap-4 sm:items-center">
          <div className="relative flex size-20 shrink-0 items-center justify-center rounded-md border bg-muted/40 p-1.5">
            <img
              alt="Ikon usaha Warung Bakso Berkah"
              className="size-full object-contain [image-rendering:pixelated]"
              height={80}
              src={GerobakFeatures}
              width={80}
            />
            <span className="absolute -right-1.5 -bottom-1.5 flex size-6 items-center justify-center rounded-full border-2 border-card bg-blue-600 text-white shadow-sm">
              <BadgeCheckIcon className="size-3.5" />
            </span>
          </div>

          <div className="flex min-w-0 flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-sm border border-blue-200 bg-blue-50 px-2 py-0.5 font-label text-xs text-blue-700 dark:border-blue-900 dark:bg-blue-950 dark:text-blue-300">
                <BadgeCheckIcon className="size-3" />
                Tanda Usaha Resmi
              </span>
              <span className="font-label text-xs tabular-nums text-muted-foreground">
                ID #UMKM-042
              </span>
            </div>
            <h2 className="font-title text-lg font-semibold tracking-tight text-foreground">
              Warung Bakso Berkah
            </h2>
            <span className="font-sans text-sm text-muted-foreground">
              Pemilik Sah:{' '}
              <strong className="font-medium text-foreground">Pak Budi</strong>{' '}
              • Kuliner &amp; POS Kasir
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-between gap-3 md:flex-col md:items-end">
          <span className="rounded-full bg-emerald-50 px-3 py-1 font-label text-xs text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
            Tersimpan Otomatis
          </span>
          <div className="hidden items-center gap-2.5 rounded-md border bg-muted/40 px-3 py-1.5 sm:flex">
            <img
              alt="Ikon perisai dan gembok keamanan BISA"
              className="size-7 shrink-0 object-contain [image-rendering:pixelated]"
              height={28}
              src={PerisaiIllustration}
              width={28}
            />
            <div className="flex flex-col">
              <span className="font-label text-xs text-foreground">
                Otoritas Penuh
              </span>
              <span className="font-label text-xs text-muted-foreground">
                PIN Owner Aktif
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 border-t bg-muted/40 px-5 py-3 sm:grid-cols-3 lg:px-6">
        {info.map((item) => (
          <div className="flex items-center gap-2" key={item.label}>
            <item.icon className={`size-4 shrink-0 ${item.iconClass}`} />
            <span className="font-label text-xs text-muted-foreground">
              {item.label}
            </span>
            <span className="font-label text-xs tabular-nums text-foreground">
              {item.value}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
