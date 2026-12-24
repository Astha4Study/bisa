import { useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  CornerDownRight,
} from 'lucide-react';
import GerobakFeatures from '@/assets/illustration/gerobak-features.png';
import { Link } from '@/components/link';

type ChapterId = 'warung' | 'grosir' | 'kafe';

const chapters: {
  id: ChapterId;
  index: string;
  category: string;
  title: string;
  listTitle: string;
  listPage: string;
  page: string;
  prompt: string;
  steps: [string, string];
}[] = [
  {
    id: 'warung',
    index: '01',
    category: 'Warung & Kuliner',
    title: 'Rekap Menu & Cek Stok',
    listTitle: 'Rekap Menu & Cek Stok',
    listPage: 'Hal. 02',
    page: 'Hal. 02',
    prompt:
      '“Rekap penjualan menu terlaris minggu ini dan cek stok daging untuk Sabtu-Minggu.”',
    steps: [
      'Planner Agent menarik ringkasan 7 hari dari database kasir POS tanpa mengubah transaksi.',
      'Inventory Agent menghitung kebutuhan bahan baku akhir pekan dan menyiapkan draf PO di Approval Gate.',
    ],
  },
  {
    id: 'grosir',
    index: '02',
    category: 'Toko Grosir',
    title: 'Tagih Faktur Jatuh Tempo',
    listTitle: 'Tagih Faktur Jatuh Tempo',
    listPage: 'Hal. 04',
    page: 'Hal. 04',
    prompt:
      '“Cari faktur pelanggan yang jatuh tempo minggu ini dan siapkan draf pesan penagihannya.”',
    steps: [
      'Planner Agent memfilter faktur belum lunas dari catatan penjualan dan mengelompokkannya per pelanggan.',
      'Finance Agent menyusun draf pesan penagihan yang sopan dan menahannya di Approval Gate sebelum dikirim.',
    ],
  },
  {
    id: 'kafe',
    index: '03',
    category: 'Kafe & Minuman',
    title: 'Audit Diskon Shift Malam',
    listTitle: 'Audit Diskon Shift Malam',
    listPage: 'Hal. 06',
    page: 'Hal. 06',
    prompt:
      '“Audit semua diskon dan void transaksi shift malam kemarin, lalu tunjukkan yang tidak wajar.”',
    steps: [
      'Planner Agent membandingkan transaksi shift malam dengan aturan diskon yang berlaku di toko.',
      'Audit Agent menandai transaksi mencurigakan dan menyiapkan laporan ringkas untuk ditinjau Owner.',
    ],
  },
];

const grid = {
  backgroundImage:
    'linear-gradient(#eef1f6 1px, transparent 1px), linear-gradient(90deg, #eef1f6 1px, transparent 1px)',
  backgroundSize: '22px 22px',
};

export default function PlayBookSection() {
  const [activeId, setActiveId] = useState<ChapterId>('warung');
  const active = chapters.find((c) => c.id === activeId) ?? chapters[0]!;

  return (
    <section
      style={grid}
      className="scroll-mt-16 bg-white pb-20"
    >
      <div className="mx-auto max-w-6xl px-5 lg:px-6">
        {/* Hardcover Book Frame */}
        <div className="rounded-lg bg-slate-900 p-3 shadow-[3px_3px_0_#0f172a] sm:p-4 lg:p-5">
          {/* Stacked Paper Edge Effect */}
          <div className="rounded-md border-2 border-slate-200 bg-slate-50 p-1 sm:p-1.5">
            {/* Open Book Spread */}
            <div className="relative grid grid-cols-1 overflow-hidden rounded-sm border border-slate-200 bg-white lg:grid-cols-12">
              {/* LEFT PAGE: Daftar Isi */}
              <div className="flex flex-col justify-between gap-6 border-b border-slate-200 bg-white p-6 lg:col-span-5 lg:border-r lg:border-b-0 lg:p-8">
                <div className="flex flex-col gap-5">
                  <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-3">
                    <div className="inline-flex items-center gap-2">
                      <BookOpen
                        className="size-4 shrink-0 text-blue-600"
                        aria-hidden="true"
                      />
                      <span className="font-label text-xs tracking-wider text-blue-600">
                        Daftar Isi • Buku BISA
                      </span>
                    </div>
                    <span className="font-label text-xs text-slate-600 tabular-nums">
                      Hal. 01
                    </span>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <h2 className="font-title text-lg font-bold leading-snug text-slate-900">
                      Buku Perintah Populer UMKM
                    </h2>
                    <p className="font-sans text-xs leading-relaxed text-slate-600">
                      Pilih bab jenis usaha di bawah untuk membuka halaman
                      perintah siap pakai.
                    </p>
                  </div>

                  {/* Book Chapter Index List */}
                  <div
                    className="flex flex-col gap-2.5"
                    role="tablist"
                    aria-label="Pilih bab jenis usaha"
                  >
                    {chapters.map((chapter) => {
                      const isActive = chapter.id === activeId;
                      return (
                        <button
                          key={chapter.id}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          onClick={() => setActiveId(chapter.id)}
                          className={`flex items-center justify-between gap-3 rounded-sm p-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                            isActive
                              ? 'border-2 border-blue-600 bg-blue-50/40'
                              : 'border border-slate-200 bg-slate-50 hover:bg-white'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <span
                              className={`shrink-0 rounded-sm px-2 py-0.5 font-label text-xs tabular-nums ${
                                isActive
                                  ? 'bg-blue-600 text-white'
                                  : 'border border-slate-200 bg-white text-slate-600'
                              }`}
                            >
                              {chapter.index}
                            </span>
                            <div className="flex min-w-0 flex-col">
                              <span
                                className={`font-label text-xs ${
                                  isActive
                                    ? 'text-blue-600'
                                    : 'text-slate-600'
                                }`}
                              >
                                {chapter.category}
                              </span>
                              <span className="font-title text-sm font-bold text-slate-900">
                                {chapter.title}
                              </span>
                            </div>
                          </div>
                          <span
                            className={`shrink-0 font-label text-xs tabular-nums ${
                              isActive ? 'text-blue-600' : 'text-slate-600'
                            }`}
                          >
                            {chapter.listPage}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Left Page Footer Stamp */}
                <div className="flex items-center justify-between gap-3 border-t border-slate-200 pt-4">
                  <span className="font-label text-xs text-slate-600">
                    EDISI UMKM • v1.0
                  </span>
                  <img
                    src={GerobakFeatures}
                    alt="Ilustrasi gerobak bakso"
                    width={2048}
                    height={2048}
                    className="size-12 object-contain [image-rendering:pixelated]"
                  />
                </div>
              </div>

              {/* CENTER BOOK SPINE / BINDING (Desktop) */}
              <div
                className="hidden flex-col items-center justify-evenly border-r border-slate-200 bg-slate-50 py-8 lg:col-span-1 lg:flex"
                aria-hidden="true"
              >
                {Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-2 w-5 rounded-full border border-slate-900/40 bg-slate-900/20"
                  />
                ))}
              </div>

              {/* RIGHT PAGE: Isi Halaman Bab Terpilih */}
              <div className="relative flex flex-col justify-between gap-6 bg-white p-6 lg:col-span-6 lg:p-8">
                {/* Bookmark Ribbon */}
                <div
                  className="absolute top-0 right-8 hidden h-10 w-7 items-center justify-center rounded-b-sm border-x-2 border-b-2 border-slate-900 bg-amber-400 sm:flex"
                  aria-hidden="true"
                >
                  <Bookmark
                    className="size-4 shrink-0 fill-slate-900 text-slate-900"
                    aria-hidden="true"
                  />
                </div>

                <div className="flex flex-col gap-5">
                  <div className="flex items-center justify-between gap-2 border-b border-slate-200 pr-10 pb-3">
                    <span className="rounded-full bg-blue-50 px-2.5 py-1 font-label text-xs text-blue-700">
                      Bab {active.index} • {active.category}
                    </span>
                    <span className="font-label text-xs text-slate-600 tabular-nums">
                      {active.page}
                    </span>
                  </div>

                  <div className="flex flex-col gap-2">
                    <span className="font-label text-xs tracking-wider text-slate-600">
                      Perintah Bahasa Alami
                    </span>
                    <div className="rounded-sm border border-slate-200 bg-slate-50 p-4 lg:p-5">
                      <p className="text-pretty font-sans text-base leading-relaxed text-slate-900">
                        {active.prompt}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 pt-1">
                    <span className="font-label text-xs tracking-wider text-slate-600">
                      Catatan Alur Agen BISA
                    </span>
                    {active.steps.map((step) => (
                      <div
                        key={step}
                        className="flex items-start gap-2.5 rounded-sm border border-slate-200 bg-white p-3.5"
                      >
                        <CornerDownRight
                          className="mt-0.5 size-4 shrink-0 text-blue-600"
                          aria-hidden="true"
                        />
                        <span className="font-sans text-xs leading-relaxed text-slate-900">
                          {step}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Right Page Footer */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 font-label text-xs text-emerald-700">
                    Wajib Persetujuan Owner
                  </span>
                  <Link
                    to="/demo"
                    className="inline-flex items-center gap-1.5 font-label text-sm text-blue-600 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600"
                  >
                    <span>Coba di Simulasi Demo</span>
                    <ArrowRight
                      className="size-4 shrink-0"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
