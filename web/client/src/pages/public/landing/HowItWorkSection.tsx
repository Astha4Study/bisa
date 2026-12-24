import type { LucideIcon } from 'lucide-react';
import {
  BrainCircuit,
  CircleCheckBig,
  NotebookPen,
  ShieldCheck,
} from 'lucide-react';
import type { KeyboardEvent, ReactNode } from 'react';
import { useState } from 'react';
import BaksoIllustration from '@/assets/illustration/bakso-illustration.png';
import {
  ApprovalPreview,
  AuditPreview,
  PlannerPreview,
  PromptPreview,
} from '@/components/workflow-previews';
import { cn } from '@/lib/utils';

const grid = {
  backgroundImage:
    'linear-gradient(#eef1f6 1px, transparent 1px), linear-gradient(90deg, #eef1f6 1px, transparent 1px)',
  backgroundSize: '22px 22px',
};

type WorkflowStep = {
  id: string;
  tabTitle: string;
  icon: LucideIcon;
  iconClass: string;
  eyebrow: string;
  eyebrowClass: string;
  title: string;
  description: string;
  preview: ReactNode;
};

const steps: WorkflowStep[] = [
  {
    id: 'step-1',
    tabTitle: '1. Input tujuan',
    icon: NotebookPen,
    iconClass: 'text-blue-600',
    eyebrow: 'Perceive • bahasa sehari-hari',
    eyebrowClass: 'text-blue-600',
    title: 'Tulis target bisnis tanpa rumus rumit',
    description:
      'Cukup ketik perintah seperti “Cek stok daging bakso untuk akhir pekan dan siapkan tagihan pelanggan yang jatuh tempo hari ini.” BISA langsung memahami konteks toko Anda.',
    preview: <PromptPreview />,
  },
  {
    id: 'step-2',
    tabTitle: '2. Agen menganalisis & menyiapkan draf',
    icon: BrainCircuit,
    iconClass: 'text-blue-600',
    eyebrow: 'Reason • multi-agent planner',
    eyebrowClass: 'text-blue-600',
    title: 'Agen membaca kasir & menyusun draf',
    description:
      'Agen Keuangan menarik 12 faktur dari database POS, memeriksa riwayat pembayaran, dan menyusun draf pesan personal untuk setiap mitra usaha.',
    preview: <PlannerPreview />,
  },
  {
    id: 'step-3',
    tabTitle: '3. Validasi manusia (approval gate)',
    icon: ShieldCheck,
    iconClass: 'text-amber-600',
    eyebrow: 'Approval gate • kendali penuh',
    eyebrowClass: 'text-amber-600',
    title: 'Semua aksi penting menunggu izin Anda',
    description:
      'Tidak ada pesan atau perubahan stok yang jalan sendiri tanpa persetujuan. Anda bisa klik Setujui, Revisi, atau Tolak dalam hitungan detik.',
    preview: <ApprovalPreview />,
  },
  {
    id: 'step-4',
    tabTitle: '4. Eksekusi & audit log',
    icon: CircleCheckBig,
    iconClass: 'text-emerald-600',
    eyebrow: 'Act & learn • audit log',
    eyebrowClass: 'text-emerald-600',
    title: 'Eksekusi otomatis dengan catatan rapi',
    description:
      'Setelah disetujui, BISA mengeksekusi pengiriman via API, mencatat setiap aksi ke Audit Log dengan hak akses RBAC, dan belajar dari preferensi Anda.',
    preview: <AuditPreview />,
  },
];

export default function HowItWorkSection() {
  const [activeStep, setActiveStep] = useState(0);

  const handleKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const next =
      (index + (event.key === 'ArrowRight' ? 1 : -1) + steps.length) %
      steps.length;
    setActiveStep(next);
    document.getElementById(`tab-${steps[next].id}`)?.focus();
  };

  return (
    <section
      id="cara-kerja"
      style={grid}
      className="scroll-mt-16 border-t border-slate-200 bg-white py-16 font-sans lg:py-20"
    >
      <div className="mx-auto max-w-6xl px-5 lg:px-6">
        <div className="mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="flex max-w-2xl flex-col gap-3">
            <span className="font-label text-xs font-medium tracking-wide text-blue-600">
              Siklus perceive–reason–act–learn
            </span>
            <h2 className="text-balance font-title text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-4xl">
              Cara kerja BISA
            </h2>
            <p className="text-pretty font-sans text-sm leading-relaxed text-slate-600 sm:text-base">
              Klik setiap tahap di bawah untuk melihat bagaimana agen AI bekerja
              bersama Anda secara transparan.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-3 self-end md:self-auto">
            <div
              aria-hidden="true"
              className="flex size-20 shrink-0 items-center justify-center overflow-hidden"
            >
              <img
                src={BaksoIllustration}
                alt=""
                width={1635}
                height={1705}
                className="size-full object-contain [image-rendering:pixelated]"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <div
            role="tablist"
            aria-label="Alur kerja BISA"
            className="grid auto-rows-fr grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
          >
            {steps.map((step, index) => {
              const isActive = activeStep === index;
              const Icon = step.icon;

              return (
                <button
                  key={step.id}
                  type="button"
                  role="tab"
                  id={`tab-${step.id}`}
                  aria-selected={isActive}
                  aria-controls={`panel-${step.id}`}
                  tabIndex={isActive ? 0 : -1}
                  onClick={() => setActiveStep(index)}
                  onKeyDown={(event) => handleKeyDown(event, index)}
                  className={cn(
                    'flex h-full items-start justify-between gap-3 rounded-lg border p-4 text-left font-sans transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2',
                    isActive
                      ? 'border-blue-600 bg-blue-50 text-slate-900'
                      : 'border-slate-200 bg-white text-slate-900 hover:bg-slate-50',
                  )}
                >
                  <div>
                    <span
                      className={cn(
                        'mb-1 block font-label text-xs tracking-wide tabular-nums',
                        isActive ? 'text-blue-600' : 'text-slate-500',
                      )}
                    >
                      Langkah 0{index + 1}
                    </span>
                    <span className="block text-balance font-sans text-base font-normal leading-snug">
                      {step.tabTitle}
                    </span>
                  </div>
                  <span
                    className={cn(
                      'flex size-9 shrink-0 items-center justify-center rounded-md border',
                      isActive
                        ? 'border-blue-200 bg-white shadow-sm'
                        : 'border-slate-200 bg-slate-50',
                    )}
                  >
                    <Icon
                      className={cn('size-4', step.iconClass)}
                      aria-hidden="true"
                    />
                  </span>
                </button>
              );
            })}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 lg:p-8">
            {steps.map((step, index) => (
              <div
                key={step.id}
                role="tabpanel"
                id={`panel-${step.id}`}
                aria-labelledby={`tab-${step.id}`}
                hidden={activeStep !== index}
                className={cn(
                  'grid-cols-1 items-center gap-6 lg:grid-cols-12',
                  activeStep === index ? 'grid' : 'hidden',
                )}
              >
                <div className="flex flex-col gap-3 lg:col-span-6">
                  <span
                    className={cn(
                      'font-label text-xs font-medium',
                      step.eyebrowClass,
                    )}
                  >
                    {step.eyebrow}
                  </span>
                  <h3 className="text-balance font-title text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                    {step.title}
                  </h3>
                  <p className="text-pretty font-sans text-sm leading-relaxed text-slate-600 sm:text-base">
                    {step.description}
                  </p>
                </div>
                {step.preview}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
