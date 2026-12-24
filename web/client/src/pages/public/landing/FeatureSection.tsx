import { useRouterState } from '@tanstack/react-router';
import type { LucideIcon } from 'lucide-react';
import {
  ArrowRight,
  CircleCheck,
  ListTree,
  Radar,
  ShieldCheck,
  Store,
  UserCheck,
  Workflow,
} from 'lucide-react';
import type { ReactNode } from 'react';
import BaksoIllustration from '@/assets/illustration/bakso-illustration.png';
import {
  AnomalyPreview,
  ApprovalGatePreview,
  TaskDecompositionPreview,
  ToolCallingPreview,
} from '@/components/feature-previews';
import { useCardReveal } from '@/hooks/use-feature-animations';
import { cn } from '@/lib/utils';

const grid = {
  backgroundImage:
    'linear-gradient(#eef1f6 1px, transparent 1px), linear-gradient(90deg, #eef1f6 1px, transparent 1px)',
  backgroundSize: '22px 22px',
};

type Feature = {
  id?: string;
  icon: LucideIcon;
  iconClass: string;
  badge: string;
  title: string;
  description: string;
  footer: string;
  footerIcon: LucideIcon;
  footerIconClass: string;
  preview: ReactNode;
};

const features: Feature[] = [
  {
    icon: ListTree,
    iconClass: 'bg-blue-50 text-blue-600',
    badge: 'Perceive & reason',
    title: 'Goal-driven task decomposition',
    description:
      'Ketik target penjualan atau operasional dalam bahasa sehari-hari, agen AI memecahnya menjadi langkah kerja otomatis.',
    footer: 'Contoh: “Tagih faktur telat minggu ini”',
    footerIcon: ArrowRight,
    footerIconClass: 'text-blue-600',
    preview: <TaskDecompositionPreview />,
  },
  {
    icon: Workflow,
    iconClass: 'bg-emerald-50 text-emerald-600',
    badge: 'Act & integrate',
    title: 'Autonomous tool calling',
    description:
      'Terhubung langsung ke database stok, kasir/POS, dan WhatsApp/email API untuk eksekusi nyata.',
    footer: 'POS • Stok gudang • WhatsApp',
    footerIcon: CircleCheck,
    footerIconClass: 'text-emerald-600',
    preview: <ToolCallingPreview />,
  },
  {
    id: 'keamanan',
    icon: Radar,
    iconClass: 'bg-amber-50 text-amber-600',
    badge: 'Anomaly guard',
    title: 'Deteksi anomali & fraud',
    description:
      'Pantau transaksi tidak wajar dengan penjelasan yang mudah dipahami pemilik usaha.',
    footer: 'Peringatan real-time + alasan jelas',
    footerIcon: ShieldCheck,
    footerIconClass: 'text-amber-600',
    preview: <AnomalyPreview />,
  },
  {
    icon: UserCheck,
    iconClass: 'bg-blue-50 text-blue-600',
    badge: 'Human control',
    title: 'Human-in-the-loop approval gate',
    description:
      'Aksi krusial (seperti kirim tagihan massal atau ubah stok) selalu menunggu persetujuan Anda.',
    footer: 'RBAC & audit log lengkap',
    footerIcon: Store,
    footerIconClass: 'text-amber-600',
    preview: <ApprovalGatePreview />,
  },
];

function FeatureCard({ feature }: { feature: Feature }) {
  const Icon = feature.icon;
  const FooterIcon = feature.footerIcon;

  return (
    <article
      id={feature.id}
      className="flex h-full scroll-mt-24 flex-col justify-between gap-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow duration-200 hover:shadow-lg"
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <div
            className={cn(
              'flex size-11 shrink-0 items-center justify-center rounded-lg border border-slate-200',
              feature.iconClass,
            )}
          >
            <Icon className="size-5" aria-hidden="true" />
          </div>
          <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 font-label text-[10px] leading-none tracking-wide text-slate-600">
            {feature.badge}
          </span>
        </div>

        <header className="flex flex-col gap-2">
          <h3 className="font-title text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
            {feature.title}
          </h3>
          <p className="text-pretty font-sans text-sm leading-relaxed text-slate-600">
            {feature.description}
          </p>
        </header>

        {feature.preview}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-slate-200 pt-4">
        <span className="font-label text-xs text-slate-500">
          {feature.footer}
        </span>
        <FooterIcon
          className={cn('size-4 shrink-0', feature.footerIconClass)}
          aria-hidden="true"
        />
      </div>
    </article>
  );
}

export default function FeatureSection() {
  const gridRef = useCardReveal();
  // header already rendered by FeaturesHeroSection on /features
  const onFeaturesPage = useRouterState({
    select: (s) => s.location.pathname.startsWith('/features'),
  });

  return (
    <section
      id="fitur"
      style={grid}
      className="scroll-mt-16 bg-white py-16 lg:py-20"
    >
      <div className="mx-auto max-w-6xl px-5 lg:px-6">
        {!onFeaturesPage && (
          <div className="mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="flex max-w-2xl flex-col gap-3">
              <span className="font-label text-xs font-medium text-blue-600">
                Arsitektur multi-agent
              </span>
              <h2 className="text-balance font-title text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-4xl">
                Bukan sekadar chatbot. Agen AI yang bekerja nyata.
              </h2>
            </div>

            <div className="flex shrink-0 items-center gap-3">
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
              <span className="max-w-40 font-label text-xs leading-relaxed text-slate-500">
                Dirancang untuk ritme kerja UMKM harian
              </span>
            </div>
          </div>
        )}

        <div
          ref={gridRef}
          className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2"
        >
          {features.map((feature) => (
            <FeatureCard key={feature.title} feature={feature} />
          ))}
        </div>
      </div>
    </section>
  );
}
