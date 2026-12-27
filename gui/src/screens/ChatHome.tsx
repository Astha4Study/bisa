import {
  ArrowRightIcon,
  ArrowUpIcon,
  BrainIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  CircleCheckIcon,
  HourglassIcon,
  LoaderCircleIcon,
  MicIcon,
  PlusIcon,
  RotateCcwIcon,
  SparklesIcon,
} from 'lucide-react';
import {
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react';
import avatarAgen from '@/assets/illustration/agent-owner.png';
import { Textarea } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export type ModeChat = 'chat' | 'agen';

interface PayloadSimulasi {
  userText: string;
  sub1Name: string;
  sub1Done: string;
  sub2Name: string;
  sub2Done: string;
  finalReply: ReactNode;
  actionLabel: string;
}

const PRESETS: Record<1 | 2 | 3, PayloadSimulasi> = {
  1: {
    userText:
      'Cek stok daging bakso dan mi kuning, lalu carikan harga pemasok termurah untuk restock.',
    sub1Name: 'Sub-Agent 01 • Stok Gudang',
    sub1Done:
      'Daging giling sisa 4,2 kg (perlu +15 kg), mi kuning sisa 3 pak (perlu +20 pak).',
    sub2Name: 'Sub-Agent 02 • Harga Pemasok',
    sub2Done:
      'Membandingkan 3 pemasok: UD Sumber Segar termurah Rp 1.890.000 (hemat Rp 145.000).',
    finalReply: (
      <>
        Stok daging bakso dan mi kuning sudah di bawah batas aman. Setelah
        membandingkan 3 pemasok di belakang layar, saya merekomendasikan PO
        #STK-091 ke <strong>UD Sumber Segar</strong> senilai{' '}
        <strong>Rp 1.890.000</strong> (hemat Rp 145.000).
      </>
    ),
    actionLabel: 'Setujui PO #STK-091',
  },
  2: {
    userText:
      'Audit semua transaksi diskon kasir hari ini dan cocokkan dengan batas aturan Policy.',
    sub1Name: 'Sub-Agent 01 • Log Kasir POS',
    sub1Done:
      'Memindai 134 struk hari ini → ditemukan 1 diskon manual 85% pada #TRX-892.',
    sub2Name: 'Sub-Agent 02 • Aturan Policy',
    sub2Done:
      'Batas diskon kasir maksimal 20% tanpa PIN; di atas 20% wajib verifikasi Owner.',
    finalReply: (
      <>
        Dari 134 struk hari ini, ditemukan{' '}
        <strong>1 transaksi anomali (#TRX-892)</strong> dengan diskon manual 85%
        (selisih Rp 425.000) yang melampaui batas Policy 20%. Transaksi ditahan
        sementara menunggu verifikasi Anda.
      </>
    ),
    actionLabel: 'Kunci & Audit #TRX-892',
  },
  3: {
    userText:
      'Ringkas total omzet hari ini dan hitung bahan baku yang paling cepat habis.',
    sub1Name: 'Sub-Agent 01 • Rekap Kasir',
    sub1Done:
      'Total 134 transaksi selesai • Omzet kotor Rp 4.850.000 (QRIS 62%, Tunai 38%).',
    sub2Name: 'Sub-Agent 02 • Analisis Menu',
    sub2Done:
      'Menu terlaris: Bakso Urat Spesial (74 porsi) • Pemakaian kuah kaldu naik 28%.',
    finalReply: (
      <>
        Omzet hari ini mencapai <strong>Rp 4.850.000</strong> dari 134 transaksi
        (62% QRIS, 38% Tunai). Menu paling laris adalah{' '}
        <strong>Bakso Urat Spesial (74 porsi)</strong>, sehingga stok daging urat
        dan kaldu disarankan ditambah 25% untuk besok.
      </>
    ),
    actionLabel: 'Simpan Ringkasan Harian',
  },
};

const saranCepat = [
  { id: 1 as const, label: 'Cek stok & harga pemasok' },
  { id: 2 as const, label: 'Audit diskon kasir hari ini' },
  { id: 3 as const, label: 'Ringkas omzet harian' },
];

interface TurnSimulasiData {
  id: number;
  payload: PayloadSimulasi;
  statis: boolean;
}

interface ChatHomeProps {
  onKirim?: (teks: string, mode: ModeChat) => void;
  resetToken?: number;
}

const pillNetral =
  'shrink-0 rounded-full border border-border bg-card px-2 py-0.5 font-label text-xs text-muted-foreground';
const pillAmber =
  'shrink-0 rounded-full bg-amber-50 px-2 py-0.5 font-label text-xs text-amber-800 dark:bg-amber-950/60 dark:text-amber-200';
const pillEmerald =
  'shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 font-label text-xs text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200';
const pillBiru =
  'shrink-0 rounded-full bg-blue-50 px-2 py-0.5 font-label text-xs text-blue-800 dark:bg-blue-950/60 dark:text-blue-200';

function BarisSubAgent({
  nama,
  deskripsi,
  progres,
  selesai,
  aktif,
  varian,
  labelStatus,
}: {
  nama: string;
  deskripsi: string;
  progres: number;
  selesai: boolean;
  aktif: boolean;
  varian: 'biru' | 'amber';
  labelStatus: string;
}) {
  const warnaBar = selesai
    ? 'bg-emerald-500'
    : varian === 'biru'
      ? 'bg-blue-600'
      : 'bg-amber-500';

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <div className="flex items-center gap-1.5">
            {selesai ? (
              <CircleCheckIcon className="size-4 shrink-0 text-emerald-500" />
            ) : aktif ? (
              <LoaderCircleIcon
                className={cn(
                  'spin-slow size-4 shrink-0',
                  varian === 'biru' ? 'text-blue-600' : 'text-amber-500',
                )}
              />
            ) : (
              <HourglassIcon className="size-4 shrink-0 text-muted-foreground" />
            )}
            <span className="truncate font-label text-xs font-medium text-foreground">
              {nama}
            </span>
          </div>
          <p className="font-sans text-[13px] leading-5 text-muted-foreground tabular-nums">
            {deskripsi}
          </p>
        </div>
        <span
          className={cn(
            selesai ? pillEmerald : aktif ? pillAmber : pillNetral,
          )}
        >
          {labelStatus}
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-border">
        <div
          className={cn(
            'h-full rounded-full transition-all duration-300',
            warnaBar,
          )}
          style={{ width: `${progres}%` }}
        />
      </div>
    </div>
  );
}

function TurnSimulasi({
  payload,
  statis,
  onPutarUlang,
}: {
  payload: PayloadSimulasi;
  statis: boolean;
  onPutarUlang?: () => void;
}) {
  const [detik, setDetik] = useState(0);
  const [faseLabel, setFaseLabel] = useState('Thinking');
  const [selesai, setSelesai] = useState(false);
  const [thinkStep2, setThinkStep2] = useState(statis);
  const [thinkSelesai, setThinkSelesai] = useState(statis);
  const [thinkOpen, setThinkOpen] = useState(!statis);
  const [procOpen, setProcOpen] = useState(true);
  const [procFase, setProcFase] = useState<'antre' | 'memproses' | 'selesai'>(
    statis ? 'memproses' : 'antre',
  );
  const [sub1, setSub1] = useState({
    progres: statis ? 72 : 8,
    deskripsi: statis
      ? 'Membaca kartu stok gudang & menghitung selisih batas aman...'
      : 'Menunggu delegasi Agen Utama...',
    selesai: false,
  });
  const [sub2, setSub2] = useState({
    progres: statis ? 45 : 8,
    deskripsi: statis
      ? 'Membandingkan katalog harga dari 3 pemasok lokal...'
      : 'Menunggu delegasi Agen Utama...',
    selesai: false,
  });
  const [finalTerlihat, setFinalTerlihat] = useState(false);
  const [aksiTerkonfirmasi, setAksiTerkonfirmasi] = useState(false);

  useEffect(() => {
    if (statis) return;

    const mulai = Date.now();
    let procInterval: number | undefined;

    const timerElapsed = window.setInterval(() => {
      setDetik((Date.now() - mulai) / 1000);
    }, 100);

    const t1 = window.setTimeout(() => {
      setThinkStep2(true);
    }, 450);

    const t2 = window.setTimeout(() => {
      setFaseLabel('Memproses');
      setThinkSelesai(true);
      setThinkOpen(false);
      setProcFase('memproses');

      let p1Val = 18;
      let p2Val = 12;
      const sub1Steps = [
        'Membuka database lokal POS...',
        'Menghitung selisih & validasi data...',
        'Menyusun ringkasan sub-tugas...',
      ];
      const sub2Steps = [
        'Mengambil data pembanding paralel...',
        'Mencocokkan aturan & estimasi...',
        'Menyiapkan hasil sub-tugas...',
      ];
      let stepIdx = 0;

      const updateParallelProgress = () => {
        if (p1Val < 95) {
          setSub1({
            progres: p1Val,
            deskripsi: sub1Steps[Math.min(stepIdx, sub1Steps.length - 1)],
            selesai: false,
          });
        }
        if (p2Val < 95) {
          setSub2({
            progres: p2Val,
            deskripsi: sub2Steps[Math.min(stepIdx, sub2Steps.length - 1)],
            selesai: false,
          });
        }
        stepIdx += 1;
        p1Val = Math.min(92, p1Val + 24);
        p2Val = Math.min(88, p2Val + 20);
      };

      updateParallelProgress();
      procInterval = window.setInterval(updateParallelProgress, 320);
    }, 900);

    const t3 = window.setTimeout(() => {
      setSub1({
        progres: 100,
        deskripsi: payload.sub1Done,
        selesai: true,
      });
    }, 1900);

    const t4 = window.setTimeout(() => {
      if (procInterval) clearInterval(procInterval);
      setSub2({
        progres: 100,
        deskripsi: payload.sub2Done,
        selesai: true,
      });
    }, 2350);

    const t5 = window.setTimeout(() => {
      clearInterval(timerElapsed);
      setProcFase('selesai');
      setProcOpen(false);
      setFinalTerlihat(true);
      setSelesai(true);
    }, 2650);

    return () => {
      clearInterval(timerElapsed);
      if (procInterval) clearInterval(procInterval);
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
      clearTimeout(t5);
    };
  }, [payload, statis]);

  const teksElapsed = selesai
    ? 'Selesai • 2.7 dtk'
    : statis
      ? 'Thinking & Memproses • 1.2 dtk'
      : `${faseLabel} • ${detik.toFixed(1)} dtk`;

  const aktifMemproses = procFase === 'memproses';

  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-[12px] border border-border bg-card">
        <img
          alt="Agen Utama BISA"
          className="pixelated size-full object-cover"
          src={avatarAgen}
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-label text-xs font-medium text-foreground">
              Agen Utama BISA
            </span>
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-label text-xs tabular-nums',
                selesai ? pillEmerald : pillBiru,
              )}
            >
              {selesai ? null : (
                <span
                  aria-hidden="true"
                  className={cn(
                    'size-1.5 rounded-full pulse-dot',
                    selesai ? 'bg-emerald-500' : 'bg-blue-600',
                  )}
                />
              )}
              <span>{teksElapsed}</span>
            </span>
          </div>
          {statis && onPutarUlang ? (
            <button
              className="inline-flex items-center gap-1 rounded-sm border border-border bg-card px-2.5 py-1 text-muted-foreground transition-colors hover:border-blue-600 hover:text-foreground"
              onClick={onPutarUlang}
              type="button"
            >
              <RotateCcwIcon className="size-4" />
              <span className="font-label text-xs font-medium">
                Putar Ulang
              </span>
            </button>
          ) : null}
        </div>

        <div
          className={cn(
            'overflow-hidden rounded-[12px] border bg-card',
            thinkSelesai ? 'border-border' : 'border-blue-600/40',
          )}
        >
          <button
            aria-expanded={thinkOpen}
            className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-muted/50"
            onClick={() => setThinkOpen((buka) => !buka)}
            type="button"
          >
            <div className="flex min-w-0 items-center gap-2">
              {thinkSelesai ? (
                <CircleCheckIcon className="size-4 shrink-0 text-emerald-500" />
              ) : (
                <BrainIcon className="size-4 shrink-0 text-blue-600" />
              )}
              <span className="truncate font-label text-xs font-medium text-foreground">
                {thinkSelesai
                  ? 'Thinking selesai • Rencana orkestrasi siap'
                  : 'Thinking — Menganalisis permintaan...'}
              </span>
              <span
                className={cn(
                  'hidden shrink-0 sm:inline-block',
                  thinkSelesai ? pillEmerald : pillBiru,
                )}
              >
                {thinkSelesai ? 'Selesai' : 'Berpikir'}
              </span>
            </div>
            {thinkOpen ? (
              <ChevronUpIcon className="size-4 shrink-0 text-muted-foreground" />
            ) : (
              <ChevronDownIcon className="size-4 shrink-0 text-muted-foreground" />
            )}
          </button>

          <div
            className="flex flex-col gap-2 border-t border-border bg-muted/40 px-3.5 py-3"
            hidden={!thinkOpen}
          >
            <div className="flex items-start gap-2">
              {thinkStep2 ? (
                <CircleCheckIcon className="mt-0.5 size-4 shrink-0 text-emerald-500" />
              ) : (
                <ArrowRightIcon className="pulse-dot mt-0.5 size-4 shrink-0 text-blue-600" />
              )}
              <p
                className={cn(
                  'font-sans text-[13px] leading-5',
                  statis ? 'text-muted-foreground' : 'text-foreground',
                )}
              >
                {statis
                  ? '1. Memahami maksud: cek sisa stok daging bakso & mi kuning, lalu bandingkan harga restock.'
                  : '1. Memahami maksud & parameter permintaan pengguna.'}
              </p>
            </div>
            <div
              className="flex items-start gap-2"
              hidden={!thinkStep2}
            >
              <CircleCheckIcon
                className={cn(
                  'mt-0.5 size-4 shrink-0',
                  thinkStep2 ? 'text-emerald-500' : 'text-blue-600',
                )}
              />
              <p
                className={cn(
                  'font-sans text-[13px] leading-5',
                  statis ? 'text-muted-foreground' : 'text-foreground',
                )}
              >
                {statis
                  ? '2. Memecah tugas ke 2 Sub-Agent paralel (Stok Gudang + Harga Pemasok) agar lebih cepat.'
                  : `2. Menugaskan ${payload.sub1Name} & ${payload.sub2Name} secara paralel.`}
              </p>
            </div>
          </div>
        </div>

        <div
          className={cn(
            'overflow-hidden rounded-[12px] border bg-card',
            aktifMemproses ? 'border-amber-500/50' : 'border-border',
          )}
        >
          <button
            aria-expanded={procOpen}
            className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-muted/50"
            onClick={() => setProcOpen((buka) => !buka)}
            type="button"
          >
            <div className="flex min-w-0 items-center gap-2">
              {procFase === 'selesai' ? (
                <CircleCheckIcon className="size-4 shrink-0 text-emerald-500" />
              ) : procFase === 'memproses' ? (
                <LoaderCircleIcon className="spin-slow size-4 shrink-0 text-blue-600" />
              ) : (
                <HourglassIcon className="size-4 shrink-0 text-muted-foreground" />
              )}
              <span className="truncate font-label text-xs font-medium text-foreground">
                {procFase === 'selesai'
                  ? '2 Sub-Agent selesai di belakang layar'
                  : procFase === 'memproses'
                    ? '2 Sub-Agent sedang memproses di belakang layar...'
                    : 'Menunggu rencana Thinking selesai...'}
              </span>
              <span
                className={cn(
                  'hidden shrink-0 sm:inline-block',
                  procFase === 'selesai'
                    ? pillEmerald
                    : procFase === 'memproses'
                      ? pillAmber
                      : 'bg-muted text-muted-foreground',
                )}
              >
                {procFase === 'selesai'
                  ? 'Terproses'
                  : procFase === 'memproses'
                    ? 'Memproses'
                    : 'Antre'}
              </span>
            </div>
            {procOpen ? (
              <ChevronUpIcon className="size-4 shrink-0 text-muted-foreground" />
            ) : (
              <ChevronDownIcon className="size-4 shrink-0 text-muted-foreground" />
            )}
          </button>

          <div
            className="flex flex-col gap-3 border-t border-border bg-muted/40 px-3.5 py-3"
            hidden={!procOpen}
          >
            <BarisSubAgent
              aktif={aktifMemproses}
              deskripsi={sub1.deskripsi}
              labelStatus={
                sub1.selesai
                  ? 'Selesai'
                  : aktifMemproses
                    ? `Proses ${sub1.progres}%`
                    : 'Siap'
              }
              nama={payload.sub1Name}
              progres={sub1.progres}
              selesai={sub1.selesai}
              varian="biru"
            />
            <div className="h-px bg-border" />
            <BarisSubAgent
              aktif={aktifMemproses}
              deskripsi={sub2.deskripsi}
              labelStatus={
                sub2.selesai
                  ? 'Selesai'
                  : aktifMemproses
                    ? `Proses ${sub2.progres}%`
                    : 'Siap'
              }
              nama={payload.sub2Name}
              progres={sub2.progres}
              selesai={sub2.selesai}
              varian="amber"
            />
          </div>
        </div>

        <div
          className="flex flex-col gap-3 rounded-[16px] rounded-tl-sm border border-border bg-card p-4 shadow-sm"
          hidden={!finalTerlihat}
        >
          <p className="font-sans text-[15px] leading-6 text-foreground text-pretty tabular-nums">
            {payload.finalReply}
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              className={cn(
                'inline-flex shrink-0 items-center gap-1.5 rounded-sm border px-3.5 py-2 transition-transform',
                aksiTerkonfirmasi
                  ? 'border-emerald-500/40 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                  : 'border-2 border-foreground bg-blue-600 text-white shadow-[2px_2px_0_#0f172a] hover:translate-x-px hover:translate-y-px hover:shadow-[1px_1px_0_#0f172a] dark:shadow-[2px_2px_0_#93c5fd] dark:hover:shadow-[1px_1px_0_#93c5fd]',
              )}
              disabled={aksiTerkonfirmasi}
              onClick={() => setAksiTerkonfirmasi(true)}
              type="button"
            >
              <CircleCheckIcon className="size-4" />
              <span className="whitespace-nowrap font-label text-xs font-medium">
                {aksiTerkonfirmasi ? 'Dikonfirmasi' : payload.actionLabel}
              </span>
            </button>
            <span className="font-label text-xs text-muted-foreground">
              {aksiTerkonfirmasi
                ? 'Dieksekusi & dicatat ke Audit Log'
                : 'Menunggu konfirmasi Anda'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ChatHome({ onKirim, resetToken }: ChatHomeProps) {
  const [mode, setMode] = useState<ModeChat>('agen');
  const [teks, setTeks] = useState('');
  const [turns, setTurns] = useState<TurnSimulasiData[]>([
    { id: 0, payload: PRESETS[1], statis: true },
  ]);
  const nextId = useRef(1);
  const formRef = useRef<HTMLFormElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const resetAwal = useRef(true);

  function resetChat() {
    setTurns([]);
    setTeks('');
    textareaRef.current?.focus();
  }

  useEffect(() => {
    if (resetAwal.current) {
      resetAwal.current = false;
      return;
    }
    resetChat();
  }, [resetToken]);

  function jalankanSimulasi(
    payload: PayloadSimulasi,
    teksKirim: string,
  ) {
    onKirim?.(teksKirim, mode);
    setTurns((prev) => [
      ...prev,
      { id: nextId.current++, payload, statis: false },
    ]);
  }

  function putarUlang() {
    setTurns([
      { id: nextId.current++, payload: PRESETS[1], statis: false },
    ]);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const bersih = teks.trim();
    if (!bersih) return;
    setTeks('');
    const payload: PayloadSimulasi =
      mode === 'chat'
        ? {
            userText: bersih,
            sub1Name: 'Sub-Agent 01 • Konteks Ringkas',
            sub1Done:
              'Membaca ringkasan status usaha terbaru secara cepat.',
            sub2Name: 'Sub-Agent 02 • Validasi Jawaban',
            sub2Done:
              'Menyesuaikan jawaban agar ringkas dan mudah dipahami.',
            finalReply:
              'Permintaan Anda sudah diproses oleh Agen Utama berdasarkan hasil kerja 2 Sub-Agent di belakang layar. Draf siap untuk Anda tinjau atau jalankan.',
            actionLabel: 'Terapkan Rekomendasi',
          }
        : {
            userText: bersih,
            sub1Name: 'Sub-Agent 01 • Pengumpul Data',
            sub1Done:
              'Mengambil data relevan dari database lokal POS & stok.',
            sub2Name: 'Sub-Agent 02 • Penyusun Aksi',
            sub2Done:
              'Menyiapkan draf rekomendasi & validasi aturan Policy.',
            finalReply:
              'Permintaan Anda sudah diproses oleh Agen Utama berdasarkan hasil kerja 2 Sub-Agent di belakang layar. Draf siap untuk Anda tinjau atau jalankan.',
            actionLabel: 'Terapkan Rekomendasi',
          };
    jalankanSimulasi(payload, bersih);
  }

  function kirimPreset(id: 1 | 2 | 3) {
    jalankanSimulasi(PRESETS[id], PRESETS[id].userText);
  }

  function isiPetunjukSuara() {
    const petunjuk =
      'Tolong cek faktur pelanggan yang telat bayar minggu ini, lalu siapkan draf pesan WhatsApp yang sopan.';
    setTeks(petunjuk);
    textareaRef.current?.focus();
  }

  const kosong = turns.length === 0;

  const composer = (
    <div
      className={cn(
        'flex w-full flex-col items-center',
        kosong
          ? 'gap-3.5'
          : 'sticky bottom-4 z-30 gap-2.5 pt-2 sm:bottom-8',
      )}
    >
      <form
        className="flex w-full flex-col gap-3 rounded-[24px] border border-border bg-card p-3 shadow-sm transition-shadow focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-600/15 sm:gap-4 sm:p-4"
        onSubmit={submit}
        ref={formRef}
      >
        <label className="sr-only" htmlFor="bisa-chat-input">
          Tulis perintah untuk Agen Utama BISA
        </label>
        <Textarea
          className="min-h-0 resize-none border-0 bg-transparent p-0 font-sans text-[15px] leading-6 text-foreground shadow-none placeholder:text-muted-foreground focus-visible:ring-0"
          id="bisa-chat-input"
          onChange={(e) => setTeks(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              formRef.current?.requestSubmit();
            }
          }}
          placeholder="Tanya apa saja tentang usaha Anda..."
          ref={textareaRef}
          rows={2}
          value={teks}
        />

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2">
            <button
              aria-label="Percakapan baru"
              className="flex size-8 items-center justify-center rounded-full border border-border bg-muted/50 text-muted-foreground transition-colors hover:border-blue-600 hover:text-foreground"
              onClick={resetChat}
              title="Percakapan baru"
              type="button"
            >
              <PlusIcon className="size-4" />
            </button>

            <div
              aria-label="Mode percakapan"
              className="inline-flex items-center rounded-full border border-border bg-muted/50 p-0.5"
              role="group"
            >
              {(['chat', 'agen'] as const).map((opsi) => (
                <button
                  aria-pressed={mode === opsi}
                  className={cn(
                    'rounded-full px-3 py-1 font-label text-xs font-medium transition-colors',
                    mode === opsi
                      ? 'border border-border bg-card text-foreground shadow-sm'
                      : 'text-muted-foreground',
                  )}
                  key={opsi}
                  onClick={() => setMode(opsi)}
                  type="button"
                >
                  {opsi === 'chat' ? 'Chat' : 'Agen'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden font-label text-xs text-muted-foreground sm:inline">
              BISA Agent 1.0
            </span>
            <button
              aria-label="Input suara"
              className="flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
              onClick={isiPetunjukSuara}
              title="Input suara"
              type="button"
            >
              <MicIcon className="size-4" />
            </button>
            <button
              aria-label="Kirim perintah"
              className="flex size-9 shrink-0 items-center justify-center rounded-full border border-foreground bg-blue-600 text-white shadow-[2px_2px_0_#0f172a] transition-transform hover:translate-x-px hover:translate-y-px hover:shadow-[1px_1px_0_#0f172a] dark:shadow-[2px_2px_0_#93c5fd] dark:hover:shadow-[1px_1px_0_#93c5fd]"
              type="submit"
            >
              <ArrowUpIcon className="size-4" />
            </button>
          </div>
        </div>
      </form>

      <div className="flex flex-wrap items-center justify-center gap-2">
        {saranCepat.map((item) => (
          <button
            className="rounded-full border border-border bg-card px-3.5 py-1.5 shadow-sm transition-colors hover:border-blue-600 hover:bg-blue-50 hover:text-blue-800 dark:hover:bg-blue-950/50 dark:hover:text-blue-200"
            key={item.id}
            onClick={() => kirimPreset(item.id)}
            type="button"
          >
            <span className="font-label text-xs font-medium text-foreground">
              {item.label}
            </span>
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div
      className={cn(
        'mx-auto flex h-full w-full max-w-3xl flex-col px-4 py-4 sm:px-6 sm:py-6',
        kosong ? 'justify-center' : 'justify-between gap-4',
      )}
    >
      {kosong ? (
        <section
          aria-label="Mulai percakapan dengan BISA"
          className="flex w-full flex-col items-center gap-5 py-6 text-center"
        >
          <div className="flex size-12 items-center justify-center rounded-full border border-blue-600/25 bg-blue-50 shadow-sm dark:bg-blue-950/50">
            <SparklesIcon className="size-6 text-blue-600" />
          </div>
          <div className="flex max-w-lg flex-col items-center gap-2">
            <h1 className="font-title text-fluid-hero font-bold tracking-tight text-foreground">
              Ada yang BISA dibantu?
            </h1>
            <p className="font-sans text-[15px] leading-6 text-muted-foreground text-pretty">
              Tanya soal penjualan, stok, tagihan, atau minta agen menjalankan
              tugas operasional usaha Anda.
            </p>
          </div>
        </section>
      ) : (
        <div className="flex flex-1 flex-col gap-5 pb-6">
          {turns.map((turn) => (
            <div className="flex flex-col gap-5" key={turn.id}>
              <div className="flex justify-end">
                <div className="max-w-[85%] rounded-[16px] rounded-tr-sm bg-blue-600 px-4 py-3 text-white shadow-sm sm:max-w-lg">
                  <p className="font-sans text-[15px] leading-6 text-pretty whitespace-pre-wrap">
                    {turn.payload.userText}
                  </p>
                </div>
              </div>
              <TurnSimulasi
                onPutarUlang={turn.statis ? putarUlang : undefined}
                payload={turn.payload}
                statis={turn.statis}
              />
            </div>
          ))}
        </div>
      )}

      {composer}
    </div>
  );
}
