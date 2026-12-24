import { Download, Monitor, Play, Pointer, ShieldCheck, Zap } from "lucide-react";
import CtaIllustration from "@/assets/illustration/illustration-CTA.png";
import { Link } from "@/components/link";

const grid = {
  backgroundImage: "linear-gradient(#eef1f6 1px, transparent 1px), linear-gradient(90deg, #eef1f6 1px, transparent 1px)",
  backgroundSize: "22px 22px",
};

type CTASectionProps = {
  variant?: 'landing' | 'download';
};

const copy = {
  landing: {
    title: 'Mulai Otomasi Bisnis UMKM Anda Hari Ini.',
    description:
      'Pasang di Windows 10/11 dalam 1 menit—langsung terhubung ke kasir POS, stok gudang, dan WhatsApp tanpa biaya langganan awal.',
  },
  download: {
    title: 'Unduh BISA Desktop untuk Kasir & Toko Anda.',
    description:
      'Ukuran file ringan 48 MB. Pasang dalam 1 menit dan langsung hubungkan ke database POS, stok gudang, serta WhatsApp.',
  },
} as const;

export default function CTASection({ variant = 'landing' }: CTASectionProps) {
  const content = copy[variant];
  return (
    <section
      id="unduh"
      style={grid}
      className={`scroll-mt-16 ${variant === 'download' ? 'py-16 lg:py-20' : 'py-14 lg:py-16'}`}
    >
      <div className="mx-auto max-w-7xl px-5 lg:px-6 bg-white">
        <div className="relative isolate min-h-126 overflow-hidden rounded-3xl border border-slate-200 shadow-sm lg:min-h-166">
          <img src={CtaIllustration} alt="" aria-hidden="true" width={2636} height={1472} className="pointer-events-none absolute inset-0 -z-10 size-full object-cover object-[70%_100%] [image-rendering:pixelated]" />

          <div className="mx-auto flex max-w-3xl flex-col items-center gap-6 px-5 pt-10 text-center sm:px-8 sm:pt-12">
            <p className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-1.5 font-label text-xs text-blue-900 shadow-sm">
              <Monitor className="size-3.5 shrink-0 text-blue-600" aria-hidden="true" />
              Aplikasi Desktop BISA v1.0 • Gratis untuk UMKM
            </p>

            <div className="flex flex-col gap-3">
              <h2 className="mx-auto max-w-md text-balance font-title text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-4xl">{content.title}</h2>
              <p className="mx-auto max-w-xl text-pretty font-sans text-sm leading-relaxed text-slate-600 sm:text-base">{content.description}</p>
            </div>

            <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
              <Link to="/" hash="unduh" className="inline-flex items-center justify-center gap-2 rounded border-2 border-slate-900 bg-blue-600 px-5 py-3 font-label text-sm font-bold text-white shadow-[3px_3px_0_#0f172a] transition hover:translate-x-px hover:translate-y-px hover:shadow-[2px_2px_0_#0f172a] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600">
                <Download className="size-4 shrink-0" aria-hidden="true" />
                Download BISA Desktop (.exe)
              </Link>
              <Link to="/demo" className="inline-flex items-center justify-center gap-2 rounded border-2 border-slate-900 bg-white px-5 py-3 font-label text-sm font-bold text-slate-900 shadow-[3px_3px_0_#0f172a] transition hover:translate-x-px hover:translate-y-px hover:shadow-[2px_2px_0_#0f172a] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600">
                <Play className="size-3.5 shrink-0 fill-current" aria-hidden="true" />
                Lihat Simulasi Alur
              </Link>
            </div>

            <ul className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 font-label text-xs text-slate-600">
              <li className="inline-flex items-center gap-1.5">
                <Zap className="size-3.5 text-emerald-500" aria-hidden="true" />
                Ringan (48 MB)
              </li>
              <li className="inline-flex items-center gap-1.5">
                <ShieldCheck className="size-3.5 text-blue-600" aria-hidden="true" />
                RBAC &amp; Audit Log
              </li>
              <li className="inline-flex items-center gap-1.5">
                <Pointer className="size-3.5 text-amber-500" aria-hidden="true" />
                100% Kendali Owner
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
