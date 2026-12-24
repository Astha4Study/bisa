import { Play, RefreshCw } from 'lucide-react';
import { Link } from '@/components/link';

const grid = {
  backgroundImage:
    'linear-gradient(#eef1f6 1px, transparent 1px), linear-gradient(90deg, #eef1f6 1px, transparent 1px)',
  backgroundSize: '22px 22px',
};

export function HowItWorksHeroSection() {
  return (
    <section
      style={grid}
      className="relative flex flex-col overflow-hidden bg-white"
    >
      <div className="mx-auto w-full max-w-7xl px-5 pt-24 pb-10 lg:px-6 lg:pt-28 lg:pb-12">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="flex max-w-2xl flex-col items-start gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 font-label text-xs text-slate-700 shadow-sm">
              <RefreshCw
                className="size-3.5 shrink-0 text-blue-600"
                aria-hidden="true"
              />
              Siklus Perceive–Reason–Act–Learn
            </span>
            <h1 className="text-balance font-title text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
              Bagaimana Agen AI BISA Bekerja Bersama Anda.
            </h1>
            <p className="text-pretty font-sans text-sm leading-relaxed text-slate-600 md:text-base">
              Setiap perintah melewati empat tahap transparan—mulai dari membaca
              data toko hingga menunggu persetujuan Owner sebelum dieksekusi.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3 self-start lg:self-auto">
            <Link
              className="inline-flex items-center gap-2 rounded border-2 border-slate-900 bg-blue-600 px-5 py-3 font-label text-sm text-white shadow-[3px_3px_0_#0f172a] transition hover:translate-x-px hover:translate-y-px hover:shadow-[2px_2px_0_#0f172a] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600"
              to="/demo"
            >
              <Play className="size-4 shrink-0 fill-current" aria-hidden="true" />
              <span className="whitespace-nowrap">Coba Simulasi Langsung</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
