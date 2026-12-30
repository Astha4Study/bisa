import { ShieldCheck } from 'lucide-react';
import { grid } from '@/lib/grid';

export default function SecurityHeroSection() {
  return (
    <section
      style={grid}
      className="relative flex flex-col overflow-hidden bg-background"
    >
      <div className="mx-auto w-full max-w-7xl px-5 pt-24 pb-10 lg:px-6 lg:pt-28 lg:pb-12">
        <div className="flex max-w-2xl flex-col items-start gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 font-label text-xs text-foreground shadow-sm">
            <ShieldCheck
              className="size-3.5 shrink-0 text-blue-600"
              aria-hidden="true"
            />
            Keamanan &amp; Tata Kelola Data
          </span>
          <h1 className="text-balance font-title text-3xl font-extrabold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-5xl">
            AI Bekerja Cepat, Kendali Tetap di Tangan Owner.
          </h1>
          <p className="text-pretty font-sans text-sm leading-relaxed text-muted-foreground md:text-base">
            BISA menerapkan kontrol akses berbasis peran (RBAC), penyimpanan
            data lokal terenkripsi, dan Audit Log permanen untuk melindungi
            transaksi UMKM Anda.
          </p>
        </div>
      </div>
    </section>
  );
}
