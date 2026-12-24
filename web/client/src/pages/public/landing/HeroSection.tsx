import { Bot, Download } from "lucide-react";
import HeroIllustration from "@/assets/illustration/illustration-hero.png";
import PenjualSip from "@/assets/illustration/penjual-sip.png";
import { Link } from "@/components/link";

const grid = {
  backgroundImage: "linear-gradient(#eef1f6 1px, transparent 1px), linear-gradient(90deg, #eef1f6 1px, transparent 1px)",
  backgroundSize: "22px 22px",
};

export default function HeroSection() {
  return (
    <section style={grid} className="relative flex min-h-screen flex-col overflow-hidden bg-white">
      <div>
        <img src={HeroIllustration} alt="Robot BISA di samping gerobak UMKM dan pohon rindang" width={762} height={389} className="pointer-events-none absolute bottom-6 right-0 z-0 block h-64 w-auto max-w-full object-contain object-bottom-right [image-rendering:pixelated] sm:h-80 lg:h-140" />
        <img src={PenjualSip} alt="Penjual sip" width={381} height={164} className="pointer-events-none absolute bottom-6 right-90 z-20 block h-12 w-auto max-w-none object-contain object-bottom-right [image-rendering:pixelated] sm:h-20 lg:h-40" />
      </div>
      <div className="relative mx-auto flex w-full max-w-7xl flex-1 flex-col px-6">
        <div className="relative z-10 flex flex-1 flex-col items-center justify-center gap-5 text-center lg:items-start lg:text-left">
          <p className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 font-label text-xs text-slate-700 shadow-sm">
            <Bot className="size-3.5 shrink-0 text-slate-700" aria-hidden="true" />
            [v1.0 Desktop] • Multi-Agent AI untuk UMKM
          </p>

          <div className="space-y-5">
            <h1 className="max-w-3xl text-balance font-title text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-4xl xl:text-5xl">Otomasi Penjualan Operasional UMKM dalam Satu Klik.</h1>
            <p className="mx-auto max-w-md font-sans text-sm leading-relaxed text-slate-600 md:text-base lg:mx-0 xl:max-w-xl">Platform AI adaptif dengan siklus Perceive–Reason–Act–Learn dan kendali Human-in-the-Loop. Dari cek faktur hingga skenario penjualan otomatis, semua tetap dalam kendali Anda.</p>
          </div>

          <div className="flex flex-col items-center gap-2 lg:items-start">
            <Link to="/" hash="unduh" className="inline-flex items-center gap-2 rounded border-2 border-slate-900 bg-blue-600 px-5 py-3 font-label text-sm font-bold text-white shadow-[3px_3px_0_#0f172a] transition hover:translate-x-px hover:translate-y-px hover:shadow-[2px_2px_0_#0f172a] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600">
              <Download className="h-4 w-4 shrink-0" />
              Download BISA for Windows (.exe)
            </Link>
            <p className="font-label text-xs text-slate-500">v1.0 • Windows 64-bit • Free for UMKM</p>
          </div>
        </div>
      </div>

      {/* Jalan */}
      <div aria-hidden="true" className="relative z-10 flex h-7.5 shrink-0 flex-col border-t-[3px] border-slate-900 bg-white">
        <div className="pt-1">
          <div className="h-0.75 bg-slate-900" />
        </div>
        <div className="h-2.5 bg-blue-600" />
        <div className="h-2.5 bg-slate-900" />
      </div>
    </section>
  );
}
