import { createFileRoute, useNavigate } from '@tanstack/react-router';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CircleAlertIcon,
  LoaderCircleIcon,
  RefreshCwIcon,
  ShieldAlertIcon,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import BaksoIllustration from '@/assets/illustration/bakso-illustration.png';
import LoginIllustration from '@/assets/illustration/login-illustration.png';
import { Logo } from '@/components/icon';
import { Link } from '@/components/link';
import { ButtonPrimary, ButtonSecondary } from '@/components/pixel-button';
import { ApiError, desktopAuthUrl, landingPathFor, verifyMagicLink } from '@/lib/auth';

export const Route = createFileRoute('/_auth/magic-link/verify/')({
  component: RouteComponent,
});

const errorConfigs = {
  expired: {
    badge: 'Token Kedaluwarsa',
    title: 'Tautan Sudah Kedaluwarsa',
    desc: 'Demi keamanan akun, magic link hanya berlaku selama 15 menit. Silakan minta tautan baru untuk masuk.',
    code: 'Kode: TOKEN_EXPIRED',
    hint: 'Tautan ini melewati batas waktu 15 menit dan tidak lagi aktif.',
  },
  used: {
    badge: 'Sudah Digunakan',
    title: 'Tautan Sudah Pernah Dipakai',
    desc: 'Magic link hanya dapat digunakan satu kali. Jika Anda perlu masuk kembali, silakan minta tautan baru.',
    code: 'Kode: TOKEN_ALREADY_USED',
    hint: 'Token sekali pakai otomatis dinonaktifkan setelah sesi pertama berhasil.',
  },
  invalid: {
    badge: 'Token Tidak Valid',
    title: 'Tautan Tidak Valid atau Rusak',
    desc: 'Kami tidak dapat mengenali token pada URL ini. Pastikan Anda menyalin tautan secara utuh atau minta tautan baru.',
    code: 'Kode: TOKEN_INVALID',
    hint: 'Parameter token tidak cocok atau terpotong saat disalin.',
  },
} as const;

type VerifyErrorKey = keyof typeof errorConfigs;

function kodeGalat(error: unknown): VerifyErrorKey {
  if (error instanceof ApiError) {
    if (error.code === 'TOKEN_EXPIRED') return 'expired';
    if (error.code === 'TOKEN_ALREADY_USED') return 'used';
  }
  return 'invalid';
}

function RingkasanToken({ token }: { token: string }) {
  const tampil = token ? `/auth/verify?token=${token.slice(0, 12)}...` : '/auth/verify?token=...';
  return (
    <div className="flex items-center gap-3 rounded-md border bg-muted/40 p-4">
      <RefreshCwIcon className="size-4 shrink-0 animate-spin text-blue-600 dark:text-blue-400" />
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="font-label text-xs text-foreground">
          Mengautentikasi token...
        </span>
        <span className="truncate font-mono text-xs text-muted-foreground">
          {tampil}
        </span>
      </div>
    </div>
  );
}

function RouteComponent() {
  const navigate = useNavigate();
  const [token] = useState(
    () => new URLSearchParams(window.location.search).get('token') ?? '',
  );
  const [desktop] = useState(
    () => new URLSearchParams(window.location.search).get('desktop') === '1',
  );
  const [galat, setGalat] = useState<VerifyErrorKey | null>(() =>
    new URLSearchParams(window.location.search).get('token') ? null : 'invalid',
  );
  // Cegah verifikasi dobel (mis. efek dipanggil dua kali): token sekali pakai
  // bisa langsung hangus di percobaan pertama lalu percobaan kedua gagal.
  const sudahVerifikasi = useRef(false);

  useEffect(() => {
    if (sudahVerifikasi.current) return;
    sudahVerifikasi.current = true;
    if (!token) {
      setGalat('invalid');
      return;
    }
    verifyMagicLink(token)
      .then((session) => {
        if (desktop) {
          window.location.href = desktopAuthUrl(session.token);
          return;
        }
        navigate({ to: landingPathFor(session) });
      })
      .catch((error) => {
        setGalat(kodeGalat(error));
      });
  }, [desktop, navigate, token]);

  const config = galat ? errorConfigs[galat] : null;

  return (
    <main className="relative min-h-screen w-full overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 bottom-12 z-0 hidden overflow-hidden select-none lg:block"
      >
        <img
          alt=""
          className="h-full w-full object-cover object-right-bottom [image-rendering:pixelated] mix-blend-multiply"
          src={LoginIllustration}
        />
      </div>

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-6xl flex-col justify-between gap-6 px-4 py-6 sm:px-6 lg:px-8">
        <header className="flex w-full items-center justify-between gap-4">
          <Link className="inline-flex items-center gap-3" to="/">
            <Logo className="h-7" />
            <span className="inline-flex items-center gap-1.5 rounded-full border bg-emerald-50 px-2.5 py-1 font-label text-xs whitespace-nowrap text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
              UMKM Workspace
            </span>
          </Link>

          <ButtonSecondary
            className="gap-1.5"
            search={desktop ? { desktop: '1' } : undefined}
            to="/magic-link/request"
          >
            <ArrowLeftIcon className="size-4" />
            <span>Minta Link Baru</span>
          </ButtonSecondary>
        </header>

        <div className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center py-4 lg:justify-start">
          <div className="flex w-full max-w-108 flex-col gap-5 rounded-lg border bg-card p-5 shadow-sm sm:p-6">
            {config ? (
              <div className="flex flex-col gap-4 py-2">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex flex-col gap-2">
                    <span className="inline-flex w-fit items-center gap-1.5 rounded-full border bg-red-50 px-2.5 py-0.5 font-label text-xs text-red-700 dark:bg-red-950 dark:text-red-300">
                      <CircleAlertIcon className="size-3.5" />
                      {config.badge}
                    </span>
                    <h1 className="text-balance font-title text-2xl font-semibold tracking-tight text-foreground">
                      {config.title}
                    </h1>
                    <p className="text-pretty font-sans text-sm text-muted-foreground">
                      {config.desc}
                    </p>
                  </div>
                  <img
                    alt="Ilustrasi pixel Gerobak Bakso BISA"
                    className="size-14 shrink-0 object-contain [image-rendering:pixelated]"
                    src={BaksoIllustration}
                  />
                </div>

                <div className="flex items-start gap-2.5 rounded-sm border border-red-200 bg-red-50 p-3.5 text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
                  <ShieldAlertIcon className="mt-0.5 size-4 shrink-0" />
                  <div className="flex flex-col gap-0.5">
                    <span className="font-label text-xs">{config.code}</span>
                    <span className="font-sans text-sm opacity-90">
                      {config.hint}
                    </span>
                  </div>
                </div>

                <ButtonPrimary
                  className="w-full gap-2 py-2.5"
                  search={desktop ? { desktop: '1' } : undefined}
                  to="/magic-link/request"
                >
                  <RefreshCwIcon className="size-4" />
                  <span>Minta Magic Link Baru</span>
                </ButtonPrimary>
              </div>
            ) : (
              <div className="flex flex-col gap-4 py-2">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex flex-col gap-2">
                    <span className="inline-flex w-fit items-center gap-1.5 rounded-full border bg-blue-50 px-2.5 py-0.5 font-label text-xs text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                      <LoaderCircleIcon className="size-3.5 animate-spin" />
                      Memvalidasi Tautan
                    </span>
                    <h1 className="text-balance font-title text-2xl font-semibold tracking-tight text-foreground">
                      Memverifikasi Akses Anda
                    </h1>
                    <p className="text-pretty font-sans text-sm text-muted-foreground">
                      Mohon tunggu sebentar, kami sedang memeriksa keabsahan token
                      dan menyiapkan sesi workspace Anda.
                    </p>
                  </div>
                  <img
                    alt="Ilustrasi pixel Gerobak Bakso BISA"
                    className="size-14 shrink-0 object-contain [image-rendering:pixelated]"
                    src={BaksoIllustration}
                  />
                </div>

                <RingkasanToken token={token} />

                <ButtonPrimary className="w-full gap-2 py-2.5" disabled type="button">
                  <span>Lanjut ke Dashboard</span>
                  <ArrowRightIcon className="size-4" />
                </ButtonPrimary>
              </div>
            )}
          </div>
        </div>

        <footer className="w-full text-center">
          <span className="font-sans text-sm text-muted-foreground tabular-nums">
            © 2026 BISA — Business Intelligence &amp; Smart Automation
          </span>
        </footer>
      </div>
    </main>
  );
}
