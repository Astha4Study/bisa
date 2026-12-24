import { Network, Play } from 'lucide-react';
import GerobakFeatures from '@/assets/illustration/gerobak-features.png';
import { Link } from '@/components/link';

const grid = {
  backgroundImage:
    'linear-gradient(#eef1f6 1px, transparent 1px), linear-gradient(90deg, #eef1f6 1px, transparent 1px)',
  backgroundSize: '22px 22px',
};

export function FeaturesHeroSection() {
  return (
    <section
      style={grid}
      className="relative flex flex-col overflow-hidden bg-white"
    >
      <div className="mx-auto w-full max-w-7xl px-5 pt-24 pb-10 lg:px-6 lg:pt-28 lg:pb-12">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="flex max-w-2xl flex-col items-start gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 font-label text-xs text-slate-700 shadow-sm">
              <Network className="size-3.5 shrink-0 text-blue-600" aria-hidden="true" />
              Arsitektur multi-agent BISA
            </span>
            <h1 className="text-balance font-title text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
              Fitur Lengkap untuk Otomasi Operasional UMKM.
            </h1>
            <p className="text-pretty font-sans text-sm leading-relaxed text-slate-600 md:text-base">
              Bukan sekadar chatbot tanya-jawab. Setiap agen BISA terhubung
              langsung ke kasir, gudang, dan WhatsApp dengan pengawasan Owner.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <img
              src={GerobakFeatures}
              alt="Ilustrasi gerobak UMKM"
              width={2048}
              height={2048}
              className="h-16 w-16 object-contain [image-rendering:pixelated]"
            />
            <Link
              to="/demo"
              className="inline-flex items-center gap-2 rounded border border-slate-200 bg-white px-4 py-2.5 font-label text-sm text-slate-900 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600"
            >
              <Play
                className="size-4 shrink-0 fill-current text-blue-600"
                aria-hidden="true"
              />
              <span className="whitespace-nowrap">Coba Demo Agen</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
