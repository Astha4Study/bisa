import {
  ChevronRightIcon,
  HandIcon,
  LockIcon,
  ShieldCheckIcon,
  TimerIcon,
  XIcon,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import ApprovalIllustration from '@/assets/illustration/approval-illustration.png';
import {
  ButtonDanger,
  ButtonPrimary,
  ButtonSecondary,
} from '@/components/pixel-button';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';

// 'PIN' = kartu sudah disetujui di antrean dan menunggu PIN Owner.
type StatusTiket = 'Menunggu' | 'PIN' | 'Setujui' | 'Tolak';

type Tiket = {
  id: string;
  agent: string;
  time: string;
  trigger: string;
  title: string;
  primary: { label: string; value: string };
  secondary: { label: string; value: string };
  status: StatusTiket;
};

// shortcut: tiket masih data lokal; ganti ke GET /approvals saat endpoint backend tersedia.
const tiketAwal: Tiket[] = [
  {
    id: 'tkt-892',
    agent: 'POS & Audit Agent',
    time: '16:15 WIB • 890 tok',
    trigger: 'Pemicu Gate: Diskon Manual > 20%',
    title: 'Anomali diskon manual 85% pada struk #TRX-892',
    primary: { label: 'Dampak Finansial', value: 'Selisih Rp 127.500' },
    secondary: { label: 'Sumber Shift', value: 'Kasir: Rina (Malam)' },
    status: 'Menunggu',
  },
  {
    id: 'tkt-po',
    agent: 'Inventory Agent',
    time: '14:20 WIB • 1.150 tok',
    trigger: 'Pemicu Gate: Nilai PO > Rp 500.000',
    title: 'Ajukan draf PO restock daging sapi (+20 kg) ke Pemasok',
    primary: { label: 'Estimasi Nilai PO', value: 'Rp 2.400.000' },
    secondary: { label: 'Status Gudang', value: 'Sisa 3 kg (+20 kg)' },
    status: 'Menunggu',
  },
];

// Batas waktu sesi PIN mengikuti best practice step-up auth: 5 menit.
const PIN_MASA_BERLAKU = 5 * 60;

const labelStatus: Record<StatusTiket, string> = {
  Menunggu: 'Ditahan',
  PIN: 'Menunggu PIN',
  Setujui: 'Disetujui',
  Tolak: 'Ditolak',
};

function toneStatus(status: StatusTiket) {
  switch (status) {
    case 'Setujui':
      return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300';
    case 'Tolak':
      return 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300';
    case 'PIN':
      return 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300';
    default:
      return 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-200';
  }
}

function formatSisa(detik: number) {
  const menit = Math.floor(detik / 60);
  const sisa = detik % 60;
  return `${menit}:${String(sisa).padStart(2, '0')}`;
}

export default function ApprovalGate() {
  const [daftar, setDaftar] = useState<Tiket[]>(tiketAwal);
  const [langkah, setLangkah] = useState<'antrean' | 'pin'>('antrean');
  const [dialogBuka, setDialogBuka] = useState(false);
  const [pin, setPin] = useState('');
  const [galat, setGalat] = useState<string | null>(null);
  const [sisaDetik, setSisaDetik] = useState(PIN_MASA_BERLAKU);

  const menunggu = daftar.filter((tiket) => tiket.status === 'Menunggu');
  const menungguPin = daftar.filter((tiket) => tiket.status === 'PIN');
  const riwayat = daftar.filter(
    (tiket) => tiket.status === 'Setujui' || tiket.status === 'Tolak',
  );

  // Hitung mundur berjalan selama ada kartu menunggu PIN, termasuk saat dialog terbuka.
  useEffect(() => {
    if (langkah !== 'pin' || menungguPin.length === 0) {
      setSisaDetik(PIN_MASA_BERLAKU);
      return;
    }
    const timer = setInterval(
      () => setSisaDetik((sisa) => (sisa > 0 ? sisa - 1 : 0)),
      1000,
    );
    return () => clearInterval(timer);
  }, [langkah, menungguPin.length]);

  // Sesi PIN kedaluwarsa: dialog ditutup dan semua kartu kembali ke antrean.
  useEffect(() => {
    if (langkah !== 'pin' || menungguPin.length === 0 || sisaDetik > 0) return;
    setDaftar((prev) =>
      prev.map((tiket) =>
        tiket.status === 'PIN' ? { ...tiket, status: 'Menunggu' } : tiket,
      ),
    );
    setDialogBuka(false);
    setPin('');
    setLangkah('antrean');
    setGalat('Sesi PIN kedaluwarsa. Kartu dikembalikan ke antrean.');
  }, [langkah, menungguPin.length, sisaDetik]);

  // Setujui satu kartu: pindah ke langkah PIN, dan lompat otomatis bila antrean habis.
  function setujui(id: string) {
    const next = daftar.map((tiket) =>
      tiket.id === id ? { ...tiket, status: 'PIN' as const } : tiket,
    );
    setDaftar(next);
    setGalat(null);
    if (!next.some((tiket) => tiket.status === 'Menunggu')) setLangkah('pin');
  }

  function setujuiSemua() {
    setDaftar((prev) =>
      prev.map((tiket) =>
        tiket.status === 'Menunggu'
          ? { ...tiket, status: 'PIN' as const }
          : tiket,
      ),
    );
    setGalat(null);
    setLangkah('pin');
  }

  // Batal per kartu di langkah PIN: kembali ke antrean.
  function batalkan(id: string) {
    const next = daftar.map((tiket) =>
      tiket.id === id ? { ...tiket, status: 'Menunggu' as const } : tiket,
    );
    setDaftar(next);
    setGalat(null);
    if (!next.some((tiket) => tiket.status === 'PIN')) setLangkah('antrean');
  }

  function batalkanSemua() {
    setDaftar((prev) =>
      prev.map((tiket) =>
        tiket.status === 'PIN' ? { ...tiket, status: 'Menunggu' as const } : tiket,
      ),
    );
    setDialogBuka(false);
    setPin('');
    setGalat(null);
    setLangkah('antrean');
  }

  function tolak(id: string) {
    setDaftar((prev) =>
      prev.map((tiket) =>
        tiket.id === id ? { ...tiket, status: 'Tolak' as const } : tiket,
      ),
    );
    setGalat(null);
  }

  function bukaDialogPin() {
    setPin('');
    setGalat(null);
    setDialogBuka(true);
  }

  function konfirmasi() {
    if (!/^\d{4}$/.test(pin)) {
      setGalat('PIN Owner harus 4 digit.');
      return;
    }
    setDaftar((prev) =>
      prev.map((tiket) =>
        tiket.status === 'PIN' ? { ...tiket, status: 'Setujui' as const } : tiket,
      ),
    );
    setDialogBuka(false);
    setPin('');
    setGalat(null);
    setLangkah('antrean');
  }

  const steps = [
    {
      label: '1. Ditahan di Approval Gate',
      icon: HandIcon,
      aktif: langkah === 'antrean',
      kosong: menunggu.length === 0,
      onClick: () => setLangkah('antrean'),
    },
    {
      label: '2. Keputusan PIN Owner',
      icon: ShieldCheckIcon,
      aktif: langkah === 'pin',
      kosong: menungguPin.length === 0,
      onClick: () => setLangkah('pin'),
    },
  ];

  function renderKartu(tiket: Tiket, mode: 'antrean' | 'pin') {
    return (
      <div
        className="flex flex-col justify-between overflow-hidden rounded-md border bg-card"
        key={tiket.id}
      >
        <div>
          <div
            className={`flex items-center justify-between gap-2 border-b px-4 py-2 ${toneStatus(tiket.status)}`}
          >
            <span className="inline-flex items-center gap-1.5">
              <TimerIcon className="size-3.5" />
              <span className="font-label text-xs">{tiket.agent}</span>
            </span>
            <span className="font-label text-xs tabular-nums">
              {tiket.time}
            </span>
          </div>

          <div className="flex flex-col gap-3 p-4">
            <div className="flex flex-col gap-1">
              <span className="font-label text-xs text-muted-foreground">
                {tiket.trigger}
              </span>
              <h3 className="font-title text-sm font-semibold text-foreground">
                {tiket.title}
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-sm border bg-muted/40 p-3">
              <div className="flex flex-col gap-0.5">
                <span className="font-label text-xs text-muted-foreground">
                  {tiket.primary.label}
                </span>
                <span className="font-sans text-sm font-medium tabular-nums text-foreground">
                  {tiket.primary.value}
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="font-label text-xs text-muted-foreground">
                  {tiket.secondary.label}
                </span>
                <span className="font-sans text-sm text-foreground">
                  {tiket.secondary.value}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t bg-muted/20 px-4 py-3">
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <LockIcon className="size-3.5" />
            <span className="font-label text-xs">Otorisasi PIN Owner</span>
          </span>
          {mode === 'antrean' ? (
            <div className="flex flex-wrap items-center gap-2">
              <ButtonSecondary onClick={() => tolak(tiket.id)} type="button">
                <XIcon className="size-3.5" />
                Tolak
              </ButtonSecondary>
              <ButtonPrimary onClick={() => setujui(tiket.id)} type="button">
                <ShieldCheckIcon className="size-3.5" />
                Setujui
              </ButtonPrimary>
            </div>
          ) : (
            <ButtonDanger onClick={() => batalkan(tiket.id)} type="button">
              <XIcon className="size-3.5" />
              Batalkan
            </ButtonDanger>
          )}
        </div>
      </div>
    );
  }

  return (
    <section className="overflow-hidden rounded-lg border bg-card shadow-sm">
      <div className="flex flex-col justify-between gap-4 border-b bg-muted/40 px-5 py-5 lg:flex-row lg:items-center lg:px-6">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-24 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted/40">
            <img
              alt="Ilustrasi pixel Owner memvalidasi Approval Gate"
              className="size-full object-contain [image-rendering:pixelated]"
              height={678}
              src={ApprovalIllustration}
              width={1568}
            />
          </div>
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-title text-base font-semibold tracking-tight text-foreground">
                Gerbang Otorisasi PIN Owner
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                <LockIcon className="size-3" />
                <span className="font-label text-xs">Gate Aktif</span>
              </span>
            </div>
            <p className="max-w-xl font-sans text-sm text-muted-foreground">
              Agen AI berhenti otomatis di gerbang ini saat aksi menyentuh
              ambang batas finansial atau komunikasi massal.
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-3 lg:flex-nowrap">
          <span className="rounded-full bg-amber-100 px-3 py-1.5 font-label text-xs tabular-nums text-amber-700 dark:bg-amber-900 dark:text-amber-200">
            {menunggu.length + menungguPin.length} Tertunda
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b bg-card px-5 py-2.5 sm:gap-3 lg:px-6">
        {steps.map((step, index) => (
          <div className="flex items-center gap-2 sm:gap-3" key={step.label}>
            {index > 0 && (
              <ChevronRightIcon className="size-3.5 text-muted-foreground" />
            )}
            <button
              className={
                step.aktif
                  ? 'inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-0.5 text-amber-700 dark:bg-amber-900 dark:text-amber-200'
                  : 'inline-flex items-center gap-1.5 text-muted-foreground enabled:hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50'
              }
              disabled={step.kosong}
              onClick={step.onClick}
              type="button"
            >
              <step.icon className="size-3.5" />
              <span className="font-label text-xs">{step.label}</span>
            </button>
          </div>
        ))}

        <div className="ml-auto">
          {langkah === 'antrean' && menunggu.length > 0 ? (
            <ButtonSecondary onClick={setujuiSemua} type="button">
              <ShieldCheckIcon className="size-4" />
              Setujui Semua
            </ButtonSecondary>
          ) : null}
          {langkah === 'pin' && menungguPin.length > 0 ? (
            <ButtonDanger onClick={batalkanSemua} type="button">
              <XIcon className="size-4" />
              Batalkan Semua
            </ButtonDanger>
          ) : null}
        </div>
      </div>

      {galat && !dialogBuka ? (
        <p className="border-b bg-red-50 px-5 py-2.5 font-sans text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
          {galat}
        </p>
      ) : null}

      {langkah === 'antrean' ? (
        <>
          <div className="grid grid-cols-1 gap-4 p-5 lg:grid-cols-2 lg:p-6">
            {menunggu.map((tiket) => renderKartu(tiket, 'antrean'))}
          </div>

          {menunggu.length === 0 ? (
            <p className="border-b bg-muted/40 px-5 py-3 font-sans text-sm text-muted-foreground lg:px-6">
              {menungguPin.length > 0
                ? 'Antrean habis. Lanjut ke keputusan PIN Owner.'
                : 'Tidak ada tiket tertunda.'}
            </p>
          ) : null}

          {riwayat.length > 0 ? (
            <div className="flex flex-col gap-2 border-t px-5 py-4 lg:px-6">
              <span className="font-label text-xs text-muted-foreground">
                Riwayat keputusan
              </span>
              <ul className="flex flex-col divide-y rounded-md border">
                {riwayat.map((tiket) => (
                  <li
                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
                    key={tiket.id}
                  >
                    <span className="font-sans text-sm text-foreground">
                      {tiket.title}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-label text-xs ${toneStatus(tiket.status)}`}
                    >
                      {labelStatus[tiket.status]}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </>
      ) : (
        <div className="flex flex-col gap-4 p-5 lg:p-6">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {menungguPin.map((tiket) => renderKartu(tiket, 'pin'))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
            <div className="flex flex-col gap-0.5">
              <span className="font-title text-sm font-semibold text-foreground">
                {menungguPin.length} tiket menunggu PIN
              </span>
              <span className="font-label text-xs tabular-nums text-muted-foreground">
                Sesi PIN berlaku {formatSisa(sisaDetik)}
              </span>
            </div>
            <ButtonPrimary onClick={bukaDialogPin} type="button">
              <ShieldCheckIcon className="size-4" />
              Masukkan PIN Owner
            </ButtonPrimary>
          </div>
        </div>
      )}

      <AlertDialog onOpenChange={setDialogBuka} open={dialogBuka}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Konfirmasi PIN Owner</AlertDialogTitle>
            <AlertDialogDescription>
              {menungguPin.length} tiket akan disetujui sekaligus. Masukkan PIN
              Owner 4 digit untuk melanjutkan. Sesi PIN berlaku{' '}
              {formatSisa(sisaDetik)}.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-xs text-foreground">
              PIN Owner
            </span>
            <Input
              autoFocus
              className="h-10 rounded-sm"
              inputMode="numeric"
              maxLength={4}
              onChange={(event) => {
                setPin(event.target.value.replace(/\D/g, '').slice(0, 4));
                setGalat(null);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') konfirmasi();
              }}
              placeholder="4 digit"
              value={pin}
            />
          </label>

          {galat ? (
            <p className="font-sans text-sm text-red-700 dark:text-red-300">
              {galat}
            </p>
          ) : null}

          <AlertDialogFooter>
            <ButtonSecondary
              disabled={sisaDetik === 0}
              onClick={() => setDialogBuka(false)}
              type="button"
            >
              Batal
            </ButtonSecondary>
            <ButtonPrimary onClick={konfirmasi} type="button">
              <ShieldCheckIcon className="size-4" />
              Setujui {menungguPin.length} Tiket
            </ButtonPrimary>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
