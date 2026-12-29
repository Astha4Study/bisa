import { Network, Play } from 'lucide-react';
import GerobakFeatures from '@/assets/illustration/gerobak-features.png';
import { ButtonSecondary } from '@/components/pixel-button';
import { grid } from '@/lib/grid';

export function FeaturesHeroSection() {
  return (
    <section
      style={grid}
      className="relative flex flex-col overflow-hidden bg-background"
    >
      <div className="mx-auto w-full max-w-7xl px-5 pt-24 pb-10 lg:px-6 lg:pt-28 lg:pb-12">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="flex max-w-2xl flex-col items-start gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 font-label text-xs text-foreground shadow-sm">
              <Network
                className="size-3.5 shrink-0 text-blue-600"
                aria-hidden="true"
              />
              Arsitektur multi-agent BISA
            </span>
            <h1 className="text-balance font-title text-3xl font-extrabold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-5xl">
              Fitur Lengkap untuk Otomasi Operasional UMKM.
            </h1>
            <p className="text-pretty font-sans text-sm leading-relaxed text-muted-foreground md:text-base">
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
            <ButtonSecondary className="gap-2" to="/demo">
              <Play
                className="size-4 shrink-0 fill-current text-blue-600"
                aria-hidden="true"
              />
              <span className="whitespace-nowrap">Coba Demo Agen</span>
            </ButtonSecondary>
          </div>
        </div>
      </div>
    </section>
  );
}
