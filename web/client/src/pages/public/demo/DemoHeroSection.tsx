import { FlaskConical } from 'lucide-react';

const grid = {
  backgroundImage:
    'linear-gradient(#eef1f6 1px, transparent 1px), linear-gradient(90deg, #eef1f6 1px, transparent 1px)',
  backgroundSize: '22px 22px',
};

export default function DemoHeroSection() {
  return (
    <section
      style={grid}
      className="relative flex flex-col overflow-hidden bg-white"
    >
      <div className="mx-auto w-full max-w-6xl px-5 pt-24 pb-8 lg:px-6 lg:pt-28 lg:pb-10">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="flex max-w-2xl flex-col items-start gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 font-label text-xs text-blue-700 shadow-sm tabular-nums">
              <FlaskConical
                className="size-3.5 shrink-0 text-blue-600"
                aria-hidden="true"
              />
              Sandbox Interaktif • Siklus Perceive–Reason–Act
            </span>
            <h1 className="text-balance font-title text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
              Uji Coba Alur Kerja Agen AI BISA.
            </h1>
            <p className="text-pretty font-sans text-sm leading-relaxed text-slate-600 md:text-base">
              Pilih skenario UMKM di bawah ini untuk melihat bagaimana BISA
              memecah tugas, menyiapkan draf, dan menunggu persetujuan Owner
              sebelum eksekusi.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
