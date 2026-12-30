import {
  CheckIcon,
  CircleAlertIcon,
  ExternalLinkIcon,
  LoaderCircleIcon,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Logo } from '@/components/logo';
import { ButtonPrimary, ButtonSecondary } from '@/components/pixel-button';

export type LoginStep = 'membuka' | 'menunggu' | 'memverifikasi' | 'terhubung';

const LANGKAH: { id: LoginStep; judul: string; detail: string }[] = [
  {
    id: 'membuka',
    judul: 'Membuka halaman login',
    detail: 'Browser diarahkan ke halaman login BISA.',
  },
  {
    id: 'menunggu',
    judul: 'Menunggu login di browser',
    detail: 'Selesaikan login di browser yang terbuka.',
  },
  {
    id: 'memverifikasi',
    judul: 'Memverifikasi sesi',
    detail: 'Token sesi diperiksa ke server BISA.',
  },
  {
    id: 'terhubung',
    judul: 'Terhubung ke akun',
    detail: 'Perangkat didaftarkan ke akun Anda.',
  },
];

const JUDUL: Record<LoginStep, string> = {
  membuka: 'Membuka halaman login…',
  menunggu: 'Menunggu login di browser…',
  memverifikasi: 'Memverifikasi sesi…',
  terhubung: 'Terhubung ke akun…',
};

interface LoginProgressProps {
  step: LoginStep;
  galat?: string;
  onOpenAgain: () => void;
  onCancel: () => void;
}

export function LoginProgress({
  step,
  galat,
  onOpenAgain,
  onCancel,
}: LoginProgressProps) {
  const indeks = LANGKAH.findIndex((l) => l.id === step);
  const persen = Math.round(((indeks + 1) / LANGKAH.length) * 100);
  const [detik, setDetik] = useState(0);

  useEffect(() => {
    setDetik(0);
    if (step !== 'menunggu' && step !== 'membuka') return;
    const timer = window.setInterval(() => setDetik((d) => d + 1), 1000);
    return () => window.clearInterval(timer);
  }, [step]);

  return (
    <div className="bg-grid flex min-h-screen items-center justify-center px-4 py-8 sm:py-10">
      <div className="flex w-full max-w-md flex-col gap-4 rounded-lg border bg-card p-5 shadow-sm sm:p-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <Logo />
          <h1 className="font-title text-fluid-page font-semibold tracking-tight text-foreground">
            {JUDUL[step]}
          </h1>
          <p className="font-sans text-sm text-muted-foreground">
            Sesi login dari website BISA dikirim otomatis ke aplikasi desktop
            ini, jadi data langsung masuk ke akun Anda.
          </p>
        </div>

        <div className="flex flex-col gap-2" aria-label="Progres login">
          <div className="flex items-center justify-between font-label text-xs text-muted-foreground">
            <span>
              Langkah {indeks + 1} dari {LANGKAH.length}
            </span>
            <span>{persen}%</span>
          </div>
          <div
            className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={persen}
          >
            <div
              className="h-full rounded-full bg-foreground transition-all duration-500 ease-out"
              style={{ width: `${persen}%` }}
            />
          </div>
        </div>

        <ol className="flex flex-col gap-1">
          {LANGKAH.map((langkah, i) => {
            const selesai = i < indeks;
            const aktif = i === indeks;
            return (
              <li
                className={
                  aktif
                    ? 'flex items-start gap-3 rounded-md border bg-muted/50 px-3 py-2.5'
                    : 'flex items-start gap-3 rounded-md px-3 py-2.5 opacity-60'
                }
                key={langkah.id}
              >
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center">
                  {selesai ? (
                    <CheckIcon className="size-4 text-emerald-600 dark:text-emerald-400" />
                  ) : aktif ? (
                    <LoaderCircleIcon className="size-4 animate-spin text-foreground" />
                  ) : (
                    <span className="size-2 rounded-full bg-muted-foreground/40" />
                  )}
                </span>
                <span className="flex flex-col gap-0.5">
                  <span className="font-sans text-sm font-medium text-foreground">
                    {langkah.judul}
                  </span>
                  <span className="font-sans text-xs text-muted-foreground">
                    {langkah.detail}
                  </span>
                </span>
              </li>
            );
          })}
        </ol>

        {step === 'menunggu' && detik > 0 ? (
          <p className="text-center font-sans text-xs text-muted-foreground">
            Menunggu {detik} detik
          </p>
        ) : null}

        {galat ? (
          <p
            className="flex items-start gap-2 rounded-sm border border-red-300 bg-red-50 px-3 py-2 font-sans text-xs text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300"
            role="alert"
          >
            <CircleAlertIcon className="mt-0.5 size-4 shrink-0" />
            <span>{galat}</span>
          </p>
        ) : null}

        <div className="mt-1 flex w-full flex-col gap-2">
          <ButtonPrimary
            className="w-full"
            onClick={onOpenAgain}
            type="button"
          >
            <ExternalLinkIcon className="size-4" />
            Buka ulang halaman login
          </ButtonPrimary>
          <ButtonSecondary className="w-full" onClick={onCancel} type="button">
            Batalkan
          </ButtonSecondary>
        </div>
      </div>
    </div>
  );
}
