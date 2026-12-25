import {
  BadgeCheckIcon,
  BotIcon,
  LaptopIcon,
  ShieldCheckIcon,
} from 'lucide-react';
import GerobakFeatures from '@/assets/illustration/gerobak-features.png';
import PerisaiIllustration from '@/assets/illustration/perisai-illustration.png';
import { apiRequest, getSession, saveSession } from '@/lib/auth';
import { Input } from '@/components/ui/input';
import { useState } from 'react';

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
  const session = getSession();
  const [storeName, setStoreName] = useState(session?.store.name || '');
  const [menyimpan, setMenyimpan] = useState(false);
  const [pesan, setPesan] = useState<string | null>(null);
  const ownerName = session?.user.name || 'Pak Budi';
  const storeSlug = session?.store.slug || 'bisa-local-development';

  const simpanNama = async () => {
    const name = storeName.trim();
    if (!name) {
      setPesan('Nama usaha tidak boleh kosong.');
      return;
    }
    setMenyimpan(true);
    setPesan(null);
    try {
      const updated = await apiRequest<{ name: string }>('/api/v1/store', {
        method: 'PUT',
        body: JSON.stringify({ name }),
      });
      const current = getSession();
      if (current) {
        saveSession({ ...current, store: { ...current.store, name: updated.name } });
      }
      setStoreName(updated.name);
      setPesan('Nama usaha tersimpan.');
    } catch {
      setPesan('Gagal menyimpan nama usaha.');
    } finally {
      setMenyimpan(false);
    }
  };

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
                ID #{storeSlug}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Input
                aria-label="Nama usaha"
                className="h-8 max-w-64 rounded-sm bg-card px-2 font-title text-base font-semibold"
                maxLength={255}
                onChange={(event) => setStoreName(event.target.value)}
                placeholder="Masukkan nama usaha"
                value={storeName}
              />
              <button
                className="rounded-sm border bg-card px-2.5 py-1 font-label text-xs text-foreground transition-colors hover:bg-muted disabled:opacity-50"
                disabled={menyimpan}
                onClick={() => void simpanNama()}
                type="button"
              >
                {menyimpan ? 'Menyimpan…' : 'Simpan'}
              </button>
              {pesan ? <span className="font-sans text-xs text-muted-foreground">{pesan}</span> : null}
            </div>
            <span className="font-sans text-sm text-muted-foreground">
              Pemilik Sah:{' '}
              <strong className="font-medium text-foreground">{ownerName}</strong>{' '}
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
