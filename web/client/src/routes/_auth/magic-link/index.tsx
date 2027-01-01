import { createFileRoute } from '@tanstack/react-router';
import {
  ArrowLeftIcon,
  ClockIcon,
  InfoIcon,
  MailCheckIcon,
  MailIcon,
  UserPlusIcon,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import BaksoIllustration from '@/assets/illustration/bakso-illustration.png';
import LoginIllustration from '@/assets/illustration/login-illustration.png';
import { Logo } from '@/components/icon';
import { Link } from '@/components/link';
import { ButtonSecondary } from '@/components/pixel-button';
import { ApiError, requestMagicLink } from '@/lib/auth';

export const Route = createFileRoute('/_auth/magic-link/')({
  component: RouteComponent,
});

const RESEND_COOLDOWN = 45;

function bacaParam(nama: string): string {
  return new URLSearchParams(window.location.search).get(nama) ?? '';
}

function RouteComponent() {
  const [email] = useState(bacaParam('email'));
  const desktop = bacaParam('desktop') === '1';
  const [detik, setDetik] = useState(RESEND_COOLDOWN);
  const [mengirim, setMengirim] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [terkirim, setTerkirim] = useState(false);

  useEffect(() => {
    if (detik <= 0) return;
    const timer = setTimeout(() => setDetik((n) => Math.max(0, n - 1)), 1000);
    return () => clearTimeout(timer);
  }, [detik]);

  const kirimUlang = async () => {
    if (!email) {
      setGalat('Email tidak ditemukan. Kembali dan isi Email Usaha dulu.');
      return;
    }
    setGalat(null);
    setMengirim(true);
    try {
      await requestMagicLink(email);
      setTerkirim(true);
      setDetik(RESEND_COOLDOWN);
    } catch (error) {
      if (error instanceof ApiError) {
        setGalat(error.details?.[0]?.message ?? error.message);
      } else {
        setGalat('Tidak dapat menghubungi server. Pastikan API berjalan.');
      }
    } finally {
      setMengirim(false);
    }
  };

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

          <div className="flex items-center gap-2.5">
            <ButtonSecondary
              className="gap-1.5"
              search={desktop ? { desktop: '1' } : undefined}
              to="/magic-link/request"
            >
              <ArrowLeftIcon className="size-4" />
              <span>Ganti Email</span>
            </ButtonSecondary>
            <ButtonSecondary
              className="hidden gap-1.5 sm:inline-flex"
              search={desktop ? { desktop: '1' } : undefined}
              to="/register"
            >
              <UserPlusIcon className="size-4" />
              <span>Daftar</span>
            </ButtonSecondary>
          </div>
        </header>

        <div className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center py-4 lg:justify-start">
          <div className="flex w-full max-w-108 flex-col gap-5 rounded-lg border bg-card p-5 shadow-sm sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-col gap-2">
                <span className="inline-flex w-fit items-center gap-1.5 rounded-full border bg-emerald-50 px-2.5 py-0.5 font-label text-xs text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  <MailCheckIcon className="size-3.5" />
                  Menunggu Konfirmasi
                </span>
                <h1 className="text-balance font-title text-2xl font-semibold tracking-tight text-foreground">
                  Cek Email Anda
                </h1>
                <p className="text-pretty font-sans text-sm text-muted-foreground">
                  Tautan masuk sekali klik sudah kami kirimkan ke kotak masuk Anda.
                </p>
              </div>
              <img
                alt="Ilustrasi pixel Gerobak Bakso BISA"
                className="size-14 shrink-0 object-contain [image-rendering:pixelated]"
                src={BaksoIllustration}
              />
            </div>

            <div className="flex items-center justify-between gap-3 rounded-md border border-emerald-300 bg-emerald-50 p-3.5 dark:border-emerald-900 dark:bg-emerald-950">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-sm bg-card">
                  <MailIcon className="size-4 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div className="flex min-w-0 flex-col">
                  <span className="font-label text-xs text-muted-foreground">
                    Dikirim ke
                  </span>
                  <strong className="truncate font-label text-sm text-foreground">
                    {email || '-'}
                  </strong>
                </div>
              </div>
              <Link
                className="inline-flex shrink-0 items-center gap-1 font-label text-xs text-blue-600 underline underline-offset-2 hover:opacity-80 dark:text-blue-400"
                search={desktop ? { desktop: '1' } : undefined}
                to="/magic-link/request"
              >
                <ArrowLeftIcon className="size-3.5" />
                Ganti Email
              </Link>
            </div>

            <div className="flex items-start gap-2.5 rounded-sm border border-amber-300 bg-amber-50 p-3.5 text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200">
              <InfoIcon className="mt-0.5 size-4 shrink-0" />
              <div className="flex flex-col gap-0.5">
                <span className="font-label text-xs">Belum melihat emailnya?</span>
                <span className="font-sans text-sm opacity-90">
                  Periksa folder <strong>Spam</strong> atau <strong>Promosi</strong>{' '}
                  jika tautan belum masuk dalam beberapa detik.
                </span>
              </div>
            </div>

            {galat ? (
              <p
                className="rounded-sm border border-red-300 bg-red-50 px-3 py-2 font-sans text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
                role="alert"
              >
                {galat}
              </p>
            ) : null}
            {terkirim ? (
              <p className="font-sans text-sm text-emerald-700 dark:text-emerald-300">
                Tautan baru sudah dikirim. Cek kotak masuk Anda lagi.
              </p>
            ) : null}

            <ButtonSecondary
              className="w-full justify-center gap-2 py-2.5"
              disabled={detik > 0 || mengirim}
              onClick={kirimUlang}
              type="button"
            >
              <ClockIcon className="size-4" />
              <span className="tabular-nums">
                {mengirim
                  ? 'Mengirim…'
                  : detik > 0
                    ? `Kirim Ulang dalam 00:${String(detik).padStart(2, '0')}`
                    : 'Kirim Ulang Magic Link'}
              </span>
            </ButtonSecondary>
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
