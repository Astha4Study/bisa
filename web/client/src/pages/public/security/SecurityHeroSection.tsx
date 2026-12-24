import { ShieldCheck } from "lucide-react";

const grid = {
  backgroundImage: "linear-gradient(#eef1f6 1px, transparent 1px), linear-gradient(90deg, #eef1f6 1px, transparent 1px)",
  backgroundSize: "22px 22px",
};

export default function SecurityHeroSection() {
  return (
    <section style={grid} className="relative flex flex-col overflow-hidden bg-white">
      <div className="mx-auto w-full max-w-7xl px-5 pt-24 pb-10 lg:px-6 lg:pt-28 lg:pb-12">
        <div className="flex max-w-2xl flex-col items-start gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 font-label text-xs text-slate-700 shadow-sm">
            <ShieldCheck className="size-3.5 shrink-0 text-blue-600" aria-hidden="true" />
            Keamanan &amp; Tata Kelola Data
          </span>
          <h1 className="text-balance font-title text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">AI Bekerja Cepat, Kendali Tetap di Tangan Owner.</h1>
          <p className="text-pretty font-sans text-sm leading-relaxed text-slate-600 md:text-base">BISA menerapkan kontrol akses berbasis peran (RBAC), penyimpanan data lokal terenkripsi, dan Audit Log permanen untuk melindungi transaksi UMKM Anda.</p>
        </div>
      </div>
    </section>
  );
}
