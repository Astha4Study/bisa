import { Play, RefreshCw } from 'lucide-react';
import { ButtonPrimary } from '@/components/pixel-button';
import { grid } from '@/lib/grid';

export function HowItWorksHeroSection() {
  return (
    <section
      style={grid}
      className="relative flex flex-col overflow-hidden bg-background"
    >
      <div className="mx-auto w-full max-w-7xl px-5 pt-24 pb-10 lg:px-6 lg:pt-28 lg:pb-12">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="flex max-w-2xl flex-col items-start gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 font-label text-xs text-foreground shadow-sm">
              <RefreshCw
                className="size-3.5 shrink-0 text-blue-600"
                aria-hidden="true"
              />
              Siklus Perceive–Reason–Act–Learn
            </span>
            <h1 className="text-balance font-title text-3xl font-extrabold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-5xl">
              Bagaimana Agen AI BISA Bekerja Bersama Anda.
            </h1>
            <p className="text-pretty font-sans text-sm leading-relaxed text-muted-foreground md:text-base">
              Setiap perintah melewati empat tahap transparan—mulai dari membaca
              data toko hingga menunggu persetujuan Owner sebelum dieksekusi.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3 self-start lg:self-auto">
            <ButtonPrimary className="gap-2" to="/demo">
              <Play
                className="size-4 shrink-0 fill-current"
                aria-hidden="true"
              />
              <span className="whitespace-nowrap">Coba Simulasi Langsung</span>
            </ButtonPrimary>
          </div>
        </div>
      </div>
    </section>
  );
}
