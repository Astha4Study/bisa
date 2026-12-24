import { useState } from 'react';
import {
  CheckCircle2,
  FileCheck2,
  Languages,
  Network,
  Package,
  PencilLine,
  ReceiptText,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import CharKasir from '@/assets/illustration/kasir-diam.png';
import CharOwner from '@/assets/illustration/pemilik-UMKM-diam.png';
import CharPenjual from '@/assets/illustration/penjual-diam.png';

const grid = {
  backgroundImage:
    'linear-gradient(#eef1f6 1px, transparent 1px), linear-gradient(90deg, #eef1f6 1px, transparent 1px)',
  backgroundSize: '22px 22px',
};

type Scenario = {
  id: number;
  tabLabel: string;
  tabTitle: string;
  tabIcon: LucideIcon;
  tabIconTone: string;
  char: string;
  prompt: string;
  tags: string[];
  trace: {
    icon: LucideIcon;
    iconTone: string;
    title: string;
    description: string;
    gate?: boolean;
  }[];
  draftSummary: string;
  draftDetail: string;
};

const scenarios: Scenario[] = [
  {
    id: 1,
    tabLabel: 'Skenario 01 • Piutang',
    tabTitle: 'Tagih Faktur Telat',
    tabIcon: ReceiptText,
    tabIconTone: 'text-blue-600',
    char: CharOwner,
    prompt:
      '“Cek faktur pelanggan yang telat bayar minggu ini dan siapkan pesan pengingat WhatsApp yang sopan untuk saya setujui.”',
    tags: ['Kasir POS', 'WhatsApp API'],
    trace: [
      {
        icon: Search,
        iconTone: 'bg-blue-50 text-blue-700',
        title: '01. Perceive — Baca Data Kasir & Piutang',
        description:
          'Memindai 48 transaksi aktif dan menemukan 12 faktur melewati jatuh tempo (> 7 hari).',
      },
      {
        icon: Network,
        iconTone: 'bg-emerald-50 text-emerald-700',
        title: '02. Reason — Susun Draf Pesan & Lampiran',
        description:
          'Menyiapkan 12 draf WhatsApp personal dengan nominal total Rp 6.270.000.',
      },
      {
        icon: ShieldCheck,
        iconTone: 'bg-amber-50 text-amber-800',
        title: '03. Approval Gate — Menunggu Validasi Owner',
        description:
          'Aksi eksternal ditahan sampai Anda menekan tombol Setujui di panel kanan.',
        gate: true,
      },
    ],
    draftSummary: 'Kirim 12 Pengingat WhatsApp • Total Rp 6.270.000',
    draftDetail:
      '“Halo Ibu Sari, izin mengingatkan faktur #INV-204 sebesar Rp 850.000 telah melewati jatuh tempo. Terima kasih.”',
  },
  {
    id: 2,
    tabLabel: 'Skenario 02 • Gudang',
    tabTitle: 'Cek Stok Daging Bakso',
    tabIcon: Package,
    tabIconTone: 'text-emerald-600',
    char: CharPenjual,
    prompt:
      '“Cek stok daging bakso untuk akhir pekan ini dan siapkan draf pesanan ke pemasok kalau stoknya kurang.”',
    tags: ['Stok Gudang', 'WhatsApp API'],
    trace: [
      {
        icon: Search,
        iconTone: 'bg-blue-50 text-blue-700',
        title: '01. Perceive — Baca Kartu Stok & Penjualan',
        description:
          'Memeriksa sisa stok daging bakso dan rata-rata pemakaian 7 hari terakhir.',
      },
      {
        icon: Network,
        iconTone: 'bg-emerald-50 text-emerald-700',
        title: '02. Reason — Hitung Kebutuhan & Susun Draf PO',
        description:
          'Menghitung kekurangan 8 kg daging dan menyiapkan draf pesanan ke pemasok utama.',
      },
      {
        icon: ShieldCheck,
        iconTone: 'bg-amber-50 text-amber-800',
        title: '03. Approval Gate — Menunggu Validasi Owner',
        description:
          'Pesanan pemasok ditahan sampai Anda menekan tombol Setujui di panel kanan.',
        gate: true,
      },
    ],
    draftSummary: 'Kirim Draf PO Pemasok • 8 kg Daging Bakso',
    draftDetail:
      '“Selamat pagi, izin pesan 8 kg daging bakso untuk pengiriman Sabtu pagi. Mohon konfirmasi ketersediaan.”',
  },
  {
    id: 3,
    tabLabel: 'Skenario 03 • Audit POS',
    tabTitle: 'Deteksi Diskon Tak Wajar',
    tabIcon: ShieldAlert,
    tabIconTone: 'text-amber-600',
    char: CharKasir,
    prompt:
      '“Periksa transaksi kasir kemarin dan tandai diskon atau void yang tidak wajar untuk saya tinjau.”',
    tags: ['Kasir POS', 'Audit Log'],
    trace: [
      {
        icon: Search,
        iconTone: 'bg-blue-50 text-blue-700',
        title: '01. Perceive — Baca Riwayat Transaksi',
        description:
          'Memindai 126 transaksi kemarin dan membandingkan dengan aturan diskon toko.',
      },
      {
        icon: Network,
        iconTone: 'bg-emerald-50 text-emerald-700',
        title: '02. Reason — Tandai Anomali & Susun Ringkasan',
        description:
          'Menemukan 2 transaksi dengan diskon 85% yang melampaui batas wajar kasir.',
      },
      {
        icon: ShieldCheck,
        iconTone: 'bg-amber-50 text-amber-800',
        title: '03. Approval Gate — Menunggu Validasi Owner',
        description:
          'Tindak lanjut transaksi ditahan sampai Anda menekan tombol Setujui di panel kanan.',
        gate: true,
      },
    ],
    draftSummary: 'Tinjau 2 Transaksi Anomali • Diskon 85%',
    draftDetail:
      '“Transaksi #TRX-892 dan #TRX-915 memakai diskon 85% di luar batas wajar. Mohon tinjau sebelum ditindaklanjuti.”',
  },
];

type Decision = 'waiting' | 'approved' | 'revision';

const decisionCopy: Record<
  Decision,
  {
    traceBadge: string;
    traceTone: string;
    gateBadge: string;
    gateTone: string;
    status: string;
    audit: string;
  }
> = {
  waiting: {
    traceBadge: 'Menunggu',
    traceTone: 'bg-blue-50 text-blue-700',
    gateBadge: 'Perlu Persetujuan',
    gateTone: 'bg-amber-50 text-amber-800',
    status: 'Menunggu verifikasi audit',
    audit: 'Audit Log: Belum ada eksekusi eksternal.',
  },
  approved: {
    traceBadge: 'Disetujui',
    traceTone: 'bg-emerald-50 text-emerald-700',
    gateBadge: 'Disetujui Owner',
    gateTone: 'bg-emerald-50 text-emerald-700',
    status: 'Menunggu verifikasi audit',
    audit: 'Audit Log: Aksi disetujui Owner dan siap dicatat permanen.',
  },
  revision: {
    traceBadge: 'Dikembalikan',
    traceTone: 'bg-amber-50 text-amber-800',
    gateBadge: 'Perlu Revisi',
    gateTone: 'bg-amber-50 text-amber-800',
    status: 'Menunggu verifikasi audit',
    audit: 'Audit Log: Draf ditahan, belum ada aksi eksternal.',
  },
};

const card =
  'flex flex-col gap-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm';
const pill = 'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-label text-xs';
const labelMd = 'font-label text-sm text-slate-900';

export default function MultiAgentWorkspaceSection() {
  const [activeId, setActiveId] = useState(1);
  const [decision, setDecision] = useState<Decision>('waiting');
  const scenario = scenarios.find((s) => s.id === activeId) ?? scenarios[0]!;
  const copy = decisionCopy[decision];
  const isApproved = decision === 'approved';

  const selectScenario = (id: number) => {
    setActiveId(id);
    setDecision('waiting');
  };

  return (
    <section style={grid} className="scroll-mt-16 bg-white pb-16 lg:pb-20">
      <div className="mx-auto max-w-6xl px-5 lg:px-6">
        {/* Scenario Tabs */}
        <div
          className="mb-6 grid grid-cols-1 gap-3.5 sm:grid-cols-3"
          role="tablist"
          aria-label="Pilih skenario demo UMKM"
        >
          {scenarios.map((item) => {
            const isActive = item.id === activeId;
            const Icon = item.tabIcon;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => selectScenario(item.id)}
                className={`flex items-center justify-between gap-3 rounded-md p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                  isActive
                    ? 'border-2 border-blue-600 bg-blue-50 text-blue-700'
                    : 'border border-slate-200 bg-white text-slate-900 hover:bg-slate-50'
                }`}
              >
                <div className="flex min-w-0 flex-col gap-1">
                  <span
                    className={`font-label text-xs ${
                      isActive ? 'opacity-80' : 'text-slate-600'
                    }`}
                  >
                    {item.tabLabel}
                  </span>
                  <span className="text-balance font-title text-sm font-bold">
                    {item.tabTitle}
                  </span>
                </div>
                <div
                  className={`flex size-10 shrink-0 items-center justify-center rounded-sm border ${
                    isActive
                      ? 'border-blue-600/30 bg-white'
                      : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <Icon
                    className={`size-5 shrink-0 ${item.tabIconTone}`}
                    aria-hidden="true"
                  />
                </div>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* LEFT: Prompt + Trace */}
          <div className={`${card} lg:col-span-7`}>
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className={labelMd}>Perintah Pemilik Usaha</span>
                <span className={`${pill} bg-blue-50 text-blue-700`}>
                  <Languages className="size-3.5 shrink-0" aria-hidden="true" />
                  Bahasa Sehari-hari
                </span>
              </div>

              <div className="flex flex-col gap-3 rounded-md border border-slate-200 bg-slate-50 p-4">
                <p className="text-pretty font-sans text-sm leading-relaxed text-slate-900">
                  {scenario.prompt}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {scenario.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-sm border border-slate-200 bg-white px-2.5 py-1 font-label text-xs text-slate-600"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setDecision('waiting')}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-sm border-2 border-slate-900 bg-blue-600 px-3.5 py-2 font-label text-sm text-white shadow-[2px_2px_0_#0f172a] transition hover:translate-x-px hover:translate-y-px hover:shadow-[1px_1px_0_#0f172a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  >
                    <RotateCcw className="size-3.5 shrink-0" aria-hidden="true" />
                    <span className="whitespace-nowrap">Jalankan Ulang Agen</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className={labelMd}>Jejak Eksekusi Agen (Trace)</span>
                <span className="font-label text-xs text-blue-600 tabular-nums">
                  3 langkah selesai • 0.8 dtk
                </span>
              </div>

              <div className="flex flex-col gap-3">
                {scenario.trace.map((step) => {
                  const Icon = step.icon;
                  return (
                    <div
                      key={step.title}
                      className={`flex items-start justify-between gap-4 rounded-md p-4 ${
                        step.gate
                          ? 'border-2 border-blue-600 bg-blue-50/40'
                          : 'border border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-sm ${step.iconTone}`}
                        >
                          <Icon className="size-4" aria-hidden="true" />
                        </div>
                        <div className="flex flex-col gap-1">
                          <span className="font-title text-sm font-bold text-slate-900">
                            {step.title}
                          </span>
                          <p className="text-pretty font-sans text-xs leading-relaxed text-slate-600 tabular-nums">
                            {step.description}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`${pill} shrink-0 py-0.5 ${
                          step.gate
                            ? copy.traceTone
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {step.gate ? copy.traceBadge : 'Selesai'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* RIGHT: Approval Gate */}
          <div className="flex flex-col gap-6 lg:col-span-5">
            <div className="flex flex-col gap-5 rounded-lg border-2 border-slate-900 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <FileCheck2
                    className="size-5 shrink-0 text-blue-600"
                    aria-hidden="true"
                  />
                  <span className="font-title text-sm font-bold text-slate-900">
                    Approval Gate
                  </span>
                </div>
                <span className={`${pill} ${copy.gateTone}`}>
                  {copy.gateBadge}
                </span>
              </div>

              <div className="flex flex-col gap-2.5 rounded-md border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-xs text-slate-600">
                    Draf Aksi Eksternal
                  </span>
                  <span className="font-label text-xs text-blue-600">
                    Owner Only
                  </span>
                </div>
                <p className="font-title text-sm font-bold text-slate-900 tabular-nums">
                  {scenario.draftSummary}
                </p>
                <p className="text-pretty font-sans text-xs leading-relaxed text-slate-600">
                  {scenario.draftDetail}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setDecision('approved')}
                  aria-pressed={isApproved}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-sm border-2 border-slate-900 bg-blue-600 px-4 py-3 font-label text-sm text-white shadow-[2px_2px_0_#0f172a] transition hover:translate-x-px hover:translate-y-px hover:shadow-[1px_1px_0_#0f172a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
                  <span className="whitespace-nowrap">Setujui &amp; Eksekusi</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDecision('revision')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-sm border border-slate-200 bg-white px-4 py-3 font-label text-sm text-slate-900 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  <PencilLine
                    className="size-4 shrink-0 text-slate-600"
                    aria-hidden="true"
                  />
                  <span className="whitespace-nowrap">Revisi</span>
                </button>
              </div>

              <div className="flex items-center gap-4 border-t border-slate-200 pt-4">
                <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-md border border-slate-200 bg-slate-50">
                  <img
                    src={scenario.char}
                    alt="Karakter Pemilik UMKM BISA"
                    width={64}
                    height={64}
                    className="size-16 object-contain [image-rendering:pixelated]"
                  />
                </div>
                <div className="flex min-w-0 flex-col gap-1">
                  <span className={labelMd}>{copy.status}</span>
                  <p className="text-pretty font-sans text-xs leading-relaxed text-slate-600 tabular-nums">
                    {copy.audit}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
