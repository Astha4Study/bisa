import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ArrowRight, Bookmark, BookOpen, CornerDownRight } from "lucide-react";
import { useRef, useState } from "react";
import GerobakFeatures from "@/assets/illustration/gerobak-features.png";
import { Link } from "@/components/link";
import { grid } from "@/lib/grid";

gsap.registerPlugin(useGSAP);

const chapters = [
  {
    id: "warung",
    index: "01",
    category: "Warung & Kuliner",
    title: "Rekap Menu & Cek Stok",
    page: "Hal. 02",
    prompt: "“Rekap penjualan menu terlaris minggu ini dan cek stok daging untuk Sabtu-Minggu.”",
    steps: ["Planner Agent menarik ringkasan 7 hari dari database kasir POS tanpa mengubah transaksi.", "Inventory Agent menghitung kebutuhan bahan baku akhir pekan dan menyiapkan draf PO di Approval Gate."],
  },
  {
    id: "grosir",
    index: "02",
    category: "Toko Grosir",
    title: "Tagih Faktur Jatuh Tempo",
    page: "Hal. 04",
    prompt: "“Cari faktur pelanggan yang jatuh tempo minggu ini dan siapkan draf pesan penagihannya.”",
    steps: ["Planner Agent memfilter faktur belum lunas dari catatan penjualan dan mengelompokkannya per pelanggan.", "Finance Agent menyusun draf pesan penagihan yang sopan dan menahannya di Approval Gate sebelum dikirim."],
  },
  {
    id: "kafe",
    index: "03",
    category: "Kafe & Minuman",
    title: "Audit Diskon Shift Malam",
    page: "Hal. 06",
    prompt: "“Audit semua diskon dan void transaksi shift malam kemarin, lalu tunjukkan yang tidak wajar.”",
    steps: ["Planner Agent membandingkan transaksi shift malam dengan aturan diskon yang berlaku di toko.", "Audit Agent menandai transaksi mencurigakan dan menyiapkan laporan ringkas untuk ditinjau Owner."],
  },
];

function PageContent({ index }: { index: number }) {
  const chapter = chapters[index]!;

  return (
    <div className="flex h-full flex-col justify-between gap-6 bg-card p-6 lg:p-8">
      <div className="flex flex-col gap-5">
        <div className="flex items-center justify-between gap-2 border-b border-border pb-3 pr-10">
          <span className="rounded-full bg-blue-500/10 px-2.5 py-1 font-label text-xs text-blue-700 dark:text-blue-300">
            Bab {chapter.index} • {chapter.category}
          </span>
          <span className="font-label text-xs tabular-nums text-muted-foreground">{chapter.page}</span>
        </div>

        <div className="flex flex-col gap-2">
          <span className="font-label text-xs tracking-wider text-muted-foreground">Perintah Bahasa Alami</span>
          <div className="rounded-sm border border-border bg-muted p-4 lg:p-5">
            <p className="text-pretty font-sans text-base leading-relaxed text-foreground">{chapter.prompt}</p>
          </div>
        </div>

        <div className="flex flex-col gap-3 pt-1">
          <span className="font-label text-xs tracking-wider text-muted-foreground">Catatan Alur Agen BISA</span>
          {chapter.steps.map((step) => (
            <div key={step} className="flex items-start gap-2.5 rounded-sm border border-border bg-card p-3.5">
              <CornerDownRight className="mt-0.5 size-4 shrink-0 text-blue-600" aria-hidden="true" />
              <span className="font-sans text-xs leading-relaxed text-foreground">{step}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 font-label text-xs text-emerald-700 dark:text-emerald-300">Wajib Persetujuan Owner</span>
        <Link to="/demo" className="inline-flex items-center gap-1.5 font-label text-sm text-blue-600 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600">
          <span>Coba di Simulasi Demo</span>
          <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

export default function PlayBookSection() {
  const ref = useRef<HTMLElement>(null);
  const [{ active, previous }, setPages] = useState<{ active: number; previous: number | null }>({ active: 0, previous: null });

  const flipping = previous !== null;
  const forward = previous !== null && active > previous;
  // Maju: halaman lama terangkat. Mundur: halaman baru turun menutupi halaman lama.
  const underIndex = previous === null || forward ? active : previous;
  const sheetIndex = previous === null ? active : forward ? previous : active;

  const openChapter = (next: number) => {
    if (next === active) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setPages({ active: next, previous: reduced ? null : active });
  };

  useGSAP(
    () => {
      if (previous === null) return;
      const from = forward ? 0 : -90;
      const to = forward ? -90 : 0;

      gsap
        .timeline({ onComplete: () => setPages((p) => ({ ...p, previous: null })) })
        .fromTo("[data-sheet]", { rotationY: from, transformOrigin: "left center" }, { rotationY: to, duration: 0.7, ease: forward ? "power2.in" : "power2.out" }, 0)
        .fromTo("[data-shade]", { opacity: forward ? 0 : 1 }, { opacity: forward ? 1 : 0, duration: 0.7, ease: "none" }, 0);
    },
    { scope: ref, dependencies: [active, previous], revertOnUpdate: true },
  );

  return (
    <section ref={ref} style={grid} className="scroll-mt-16 bg-background pb-20">
      <div className="mx-auto max-w-6xl px-5 lg:px-6">
        <div className="rounded-lg bg-slate-900 p-3 shadow-[3px_3px_0_#0f172a] sm:p-4 lg:p-5">
          <div className="rounded-md border-2 border-border bg-muted p-1 sm:p-1.5">
            <div className="relative grid grid-cols-1 overflow-hidden rounded-sm border border-border bg-card lg:grid-cols-12">
              <div className="flex flex-col justify-between gap-6 border-b border-border bg-card p-6 lg:col-span-5 lg:border-b-0 lg:border-r lg:p-8">
                <div className="flex flex-col gap-5">
                  <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
                    <div className="inline-flex items-center gap-2">
                      <BookOpen className="size-4 shrink-0 text-blue-600" aria-hidden="true" />
                      <span className="font-label text-xs tracking-wider text-blue-600">Daftar Isi • Buku BISA</span>
                    </div>
                    <span className="font-label text-xs tabular-nums text-muted-foreground">Hal. 01</span>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <h2 className="font-title text-lg font-bold leading-snug text-foreground">Buku Perintah Populer UMKM</h2>
                    <p className="font-sans text-xs leading-relaxed text-muted-foreground">Pilih bab jenis usaha di bawah untuk membuka halaman perintah siap pakai.</p>
                  </div>

                  <div className="flex flex-col gap-2.5" role="tablist" aria-label="Pilih bab jenis usaha">
                    {chapters.map((chapter, i) => {
                      const isActive = i === active;
                      return (
                        <button
                          key={chapter.id}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          onClick={() => openChapter(i)}
                          className={`flex items-center justify-between gap-3 rounded-sm p-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${isActive ? "border-2 border-blue-600 bg-blue-500/10" : "border border-border bg-muted hover:bg-card"}`}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <span className={`shrink-0 rounded-sm px-2 py-0.5 font-label text-xs tabular-nums ${isActive ? "bg-blue-600 text-white" : "border border-border bg-card text-muted-foreground"}`}>{chapter.index}</span>
                            <div className="flex min-w-0 flex-col">
                              <span className={`font-label text-xs ${isActive ? "text-blue-600" : "text-muted-foreground"}`}>{chapter.category}</span>
                              <span className="font-title text-sm font-bold text-foreground">{chapter.title}</span>
                            </div>
                          </div>
                          <span className={`shrink-0 font-label text-xs tabular-nums ${isActive ? "text-blue-600" : "text-muted-foreground"}`}>{chapter.page}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
                  <span className="font-label text-xs text-muted-foreground">EDISI UMKM • v1.0</span>
                  <img src={GerobakFeatures} alt="Ilustrasi gerobak bakso" width={2048} height={2048} className="size-12 object-contain [image-rendering:pixelated]" />
                </div>
              </div>

              <div className="hidden flex-col items-center justify-evenly border-r border-border bg-muted py-8 lg:col-span-1 lg:flex" aria-hidden="true">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="relative z-30 h-2.5 w-8 rounded-full border border-slate-500 bg-linear-to-b from-slate-100 via-slate-300 to-slate-500 shadow-sm" />
                ))}
              </div>

              <div className="relative perspective-origin-[left_center] perspective-[1800px] lg:col-span-6 lg:perspective-origin-[-8.333%_center]">
                <PageContent index={underIndex} />

                {flipping && (
                  <div data-sheet aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 right-0 z-20 transform-3d lg:left-[-8.333%]">
                    <div className="absolute inset-0 overflow-hidden bg-card shadow-xl backface-hidden">
                      {/* padding kiri menjaga isi tetap sejajar dengan halaman di bawahnya */}
                      <div className="h-full lg:pl-[7.692%]">
                        <PageContent index={sheetIndex} />
                      </div>
                      <div data-shade className="absolute inset-0 bg-linear-to-r from-slate-900/25 via-slate-900/5 to-transparent" />
                    </div>
                  </div>
                )}

                <div className="absolute right-8 top-0 z-30 hidden h-10 w-7 items-center justify-center rounded-b-sm border-x-2 border-b-2 border-slate-900 bg-amber-400 sm:flex" aria-hidden="true">
                  <Bookmark className="size-4 shrink-0 fill-slate-900 text-foreground" aria-hidden="true" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
