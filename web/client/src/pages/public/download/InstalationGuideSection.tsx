import type { LucideIcon } from 'lucide-react';
import {
  Award,
  BadgeCheck,
  CheckCircle2,
  Cpu,
  HardDrive,
  Lightbulb,
  Monitor,
  Pin,
  QrCode,
  Receipt,
  ShieldCheck,
  Timer,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { useState } from 'react';
import { grid } from '@/lib/grid';

type StepId = 1 | 2 | 3;

const steps: {
  id: StepId;
  tabLabel: string;
  tabTitle: string;
  icon: LucideIcon;
  content: ReactNode;
}[] = [
  {
    id: 1,
    tabLabel: '01 • Pasang',
    tabTitle: 'Jalankan .exe',
    icon: Monitor,
    content: (
      <>
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-border bg-card p-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-sm bg-blue-500/10 text-blue-700 dark:text-blue-300">
              <Monitor className="size-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <span className="block truncate font-title text-sm font-bold text-foreground">
                BISA_Setup_v1.0.2.exe
              </span>
              <span className="block truncate font-label text-xs text-muted-foreground tabular-nums">
                48 MB • C:\Program Files\BISA\
              </span>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 font-label text-xs text-emerald-700 dark:text-emerald-300">
            <BadgeCheck className="size-3.5 shrink-0" aria-hidden="true" />
            Signed
          </span>
        </div>
        <p className="font-sans text-xs leading-relaxed text-foreground">
          Klik dua kali installer dan tekan <strong>Pasang</strong>. Tidak perlu
          instalasi database terpisah, Docker, atau konfigurasi server rumit.
        </p>
        <div className="flex items-start gap-2 rounded-sm border border-border bg-amber-500/10 p-2.5">
          <Lightbulb
            className="mt-0.5 size-4 shrink-0 text-amber-700"
            aria-hidden="true"
          />
          <span className="font-sans text-xs leading-relaxed text-amber-800 dark:text-amber-300">
            Tips: Jika muncul peringatan Windows SmartScreen, klik{' '}
            <strong>More info</strong> lalu <strong>Run anyway</strong>.
          </span>
        </div>
      </>
    ),
  },
  {
    id: 2,
    tabLabel: '02 • Hubungkan',
    tabTitle: 'POS & WhatsApp',
    icon: QrCode,
    content: (
      <>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {[
            {
              icon: Receipt,
              title: 'Folder POS Lokal',
              sub: 'SQLite / CSV / Excel',
              tone: 'bg-blue-500/10 text-blue-700 dark:text-blue-300',
            },
            {
              icon: QrCode,
              title: 'Scan QR WhatsApp',
              sub: '1x Tautan Toko',
              tone: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex items-center gap-2.5 rounded-sm border border-border bg-card p-3"
              >
                <div
                  className={`flex size-8 shrink-0 items-center justify-center rounded-sm ${item.tone}`}
                >
                  <Icon className="size-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <span className="block truncate font-title text-sm font-bold text-foreground">
                    {item.title}
                  </span>
                  <span className="block truncate font-label text-xs text-muted-foreground">
                    {item.sub}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
        <p className="font-sans text-xs leading-relaxed text-foreground">
          Pilih folder data kasir Anda lalu pindai QR WhatsApp dari HP toko.
          BISA langsung membaca daftar menu, stok bahan, dan riwayat struk.
        </p>
        <div className="flex items-start gap-2 rounded-sm border border-border bg-emerald-500/10 p-2.5">
          <CheckCircle2
            className="mt-0.5 size-4 shrink-0 text-emerald-700 dark:text-emerald-300"
            aria-hidden="true"
          />
          <span className="font-sans text-xs leading-relaxed text-emerald-800">
            Semua data tetap tersimpan lokal di komputer kasir dan terenkripsi
            AES-256.
          </span>
        </div>
      </>
    ),
  },
  {
    id: 3,
    tabLabel: '03 • Amankan',
    tabTitle: 'PIN Owner',
    icon: Pin,
    content: (
      <>
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-border bg-card p-3">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-sm bg-blue-500/10 text-blue-700 dark:text-blue-300">
              <Pin className="size-4" aria-hidden="true" />
            </div>
            <div>
              <span className="block font-title text-sm font-bold text-foreground">
                PIN Owner (6 Digit)
              </span>
              <span className="font-label text-xs text-muted-foreground tabular-nums">
                • • • • • • Approval Gate Aktif
              </span>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/10 px-2.5 py-0.5 font-label text-xs text-blue-700 dark:text-blue-300">
            <ShieldCheck className="size-3.5 shrink-0" aria-hidden="true" />
            Owner Only
          </span>
        </div>
        <p className="font-sans text-xs leading-relaxed text-foreground">
          Buat PIN khusus Pemilik Usaha. Aksi sensitif seperti kirim WhatsApp
          massal, ubah harga, dan diskon di atas batas wajar wajib verifikasi
          PIN ini.
        </p>
        <div className="flex items-start gap-2 rounded-sm border border-border bg-blue-500/10 p-2.5">
          <ShieldCheck
            className="mt-0.5 size-4 shrink-0 text-blue-700 dark:text-blue-300"
            aria-hidden="true"
          />
          <span className="font-sans text-xs leading-relaxed text-blue-800">
            Selesai! Kasir dan staf gudang bisa langsung bekerja tanpa akses ke
            pengaturan Owner.
          </span>
        </div>
      </>
    ),
  },
];

const specs: {
  icon: LucideIcon;
  label: string;
  value: string;
  badge?: boolean;
}[] = [
  { icon: Monitor, label: 'Sistem Operasi', value: 'Win 10 / 11 (64-bit)' },
  { icon: Cpu, label: 'RAM Minimum', value: '4 GB RAM' },
  { icon: HardDrive, label: 'Ruang Disk', value: '150 MB Kosong' },
  { icon: Award, label: 'Lisensi UMKM', value: 'Gratis Awal', badge: true },
];

const support = ['SQLite', 'Excel / CSV', 'POS Lokal'];

const card =
  'flex flex-col justify-between gap-5 rounded-lg border border-border bg-card p-6 shadow-sm';

export default function InstalationGuideSection() {
  const [activeStep, setActiveStep] = useState<StepId>(1);
  const active = steps.find((s) => s.id === activeStep) ?? steps[0]!;

  return (
    <section style={grid} className="scroll-mt-16 bg-background pb-20">
      <div className="mx-auto max-w-6xl px-5 lg:px-6">
        <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
          {/* Left: Setup Wizard */}
          <div className={`${card} lg:col-span-7`}>
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="mb-1 block font-label text-sm text-blue-600">
                    Panduan Instalasi 1 Menit
                  </span>
                  <h2 className="font-title text-xl font-bold tracking-tight text-foreground">
                    3 Langkah Mulai Pakai BISA
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 font-label text-xs text-emerald-700 dark:text-emerald-300">
                  <Timer className="size-3.5 shrink-0" aria-hidden="true" />
                  ~60 Detik
                </span>
              </div>

              {/* Stepper Tabs */}
              <div
                className="grid grid-cols-1 gap-2 sm:grid-cols-3"
                role="tablist"
                aria-label="Langkah instalasi BISA"
              >
                {steps.map((step) => {
                  const isActive = step.id === activeStep;
                  return (
                    <button
                      key={step.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveStep(step.id)}
                      className={`rounded-md border p-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                        isActive
                          ? 'border-blue-600/30 bg-blue-500/10 text-blue-700 dark:text-blue-300'
                          : 'border-border bg-muted text-muted-foreground hover:bg-card'
                      }`}
                    >
                      <span className="block font-label text-xs tabular-nums">
                        {step.tabLabel}
                      </span>
                      <span className="block font-title text-sm font-bold">
                        {step.tabTitle}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Installer Window Preview */}
              <div className="overflow-hidden rounded-md border border-border bg-muted">
                <div className="flex items-center justify-between gap-2 border-b border-border bg-card px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <span
                      className="size-2.5 rounded-full bg-emerald-500"
                      aria-hidden="true"
                    />
                    <span className="font-label text-xs text-foreground tabular-nums">
                      BISA Setup Wizard v1.0.2
                    </span>
                  </div>
                  <span className="font-label text-xs text-muted-foreground tabular-nums">
                    Langkah {active.id} dari {steps.length}
                  </span>
                </div>
                <div className="flex flex-col gap-3 p-4">{active.content}</div>
              </div>
            </div>
          </div>

          {/* Right: Specs & Checksum */}
          <div className={`${card} lg:col-span-5`}>
            <div className="flex flex-col gap-4">
              <div>
                <span className="mb-1 block font-label text-sm text-blue-600">
                  Spesifikasi &amp; Verifikasi
                </span>
                <h2 className="font-title text-xl font-bold tracking-tight text-foreground">
                  Ringan di Laptop Kasir Standar
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {specs.map((spec) => {
                  const Icon = spec.icon;
                  return (
                    <div
                      key={spec.label}
                      className="flex flex-col gap-1.5 rounded-md border border-border bg-muted p-3.5"
                    >
                      <Icon
                        className="size-5 shrink-0 text-blue-600"
                        aria-hidden="true"
                      />
                      <span className="font-label text-xs text-muted-foreground">
                        {spec.label}
                      </span>
                      {spec.badge ? (
                        <span className="self-start rounded-full bg-emerald-500/10 px-2.5 py-0.5 font-label text-xs text-emerald-700 dark:text-emerald-300">
                          {spec.value}
                        </span>
                      ) : (
                        <span className="font-title text-sm font-bold text-foreground tabular-nums">
                          {spec.value}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-2 rounded-md border border-border bg-muted p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-xs text-foreground">
                  SHA-256 Installer
                </span>
                <span className="font-label text-xs text-muted-foreground tabular-nums">
                  8f3c91a4...e20b
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 border-t border-border pt-2">
                <span className="font-label text-xs text-muted-foreground">
                  Mendukung:
                </span>
                {support.map((item) => (
                  <span
                    key={item}
                    className="rounded-sm border border-border bg-card px-2 py-0.5 font-label text-xs text-foreground"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
