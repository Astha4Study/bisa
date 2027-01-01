import { createFileRoute } from '@tanstack/react-router';
import {
  ArrowLeftIcon,
  ShieldCheckIcon,
  SparklesIcon,
  UserPlusIcon,
} from 'lucide-react';
import { type FormEvent, useState } from 'react';
import BaksoIllustration from '@/assets/illustration/bakso-illustration.png';
import { Logo } from '@/components/icon';
import { Link } from '@/components/link';
import { ButtonPrimary, ButtonSecondary } from '@/components/pixel-button';
import { Input } from '@/components/ui/input';
import { ApiError, requestMagicLink } from '@/lib/auth';

export const Route = createFileRoute('/_auth/magic-link/request/')({
  component: RouteComponent,
});

function bacaParam(nama: string): string {
  return new URLSearchParams(window.location.search).get(nama) ?? '';
}

function RouteComponent() {
  const [email, setEmail] = useState('');
  const desktop = bacaParam('desktop') === '1';
  const [galat, setGalat] = useState<string | null>(null);
  const [mengirim, setMengirim] = useState(false);

  const kirim = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setGalat(null);
    const surel = email.trim();
    if (!surel) {
      setGalat('Isi Email Usaha dulu.');
      return;
    }
    setMengirim(true);
    try {
      await requestMagicLink(surel);
      const params = new URLSearchParams({ email: surel });
      if (desktop) params.set('desktop', '1');
      window.location.href = `/magic-link?${params.toString()}`;
    } catch (error) {
      setMengirim(false);
      if (error instanceof ApiError) {
        setGalat(error.details?.[0]?.message ?? error.message);
        return;
      }
      setGalat('Tidak dapat menghubungi server. Pastikan API berjalan.');
    }
  };

  return (
    <main className="relative min-h-screen w-full overflow-hidden">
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
              to="/login"
            >
              <ArrowLeftIcon className="size-4" />
              <span>Kembali ke Masuk</span>
            </ButtonSecondary>
            <ButtonSecondary
              className="hidden gap-1.5 sm:inline-flex"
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
                <span className="inline-flex w-fit items-center gap-1.5 rounded-full border bg-blue-50 px-2.5 py-0.5 font-label text-xs text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                  <SparklesIcon className="size-3.5" />
                  Tanpa Kata Sandi
                </span>
                <h1 className="text-balance font-title text-2xl font-semibold tracking-tight text-foreground">
                  Masuk dengan Magic Link
                </h1>
                <p className="text-pretty font-sans text-sm text-muted-foreground">
                  Masukkan email usaha Anda. Kami akan mengirimkan tautan masuk
                  sekali klik ke kotak masuk Anda.
                </p>
              </div>
              <img
                alt="Ilustrasi pixel Gerobak Bakso BISA"
                className="size-14 shrink-0 object-contain [image-rendering:pixelated]"
                src={BaksoIllustration}
              />
            </div>

            {galat ? (
              <p
                className="rounded-sm border border-red-300 bg-red-50 px-3 py-2 font-sans text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
                role="alert"
              >
                {galat}
              </p>
            ) : null}

            <form className="flex flex-col gap-4" onSubmit={kirim}>
              {/* biome-ignore lint/a11y/noLabelWithoutControl: label membungkus komponen Input shadcn */}
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-xs text-foreground">
                  Email Usaha
                </span>
                <Input
                  className="h-11 rounded-sm bg-card px-3.5 font-sans text-sm"
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="nama@usahaanda.id"
                  required
                  type="email"
                  value={email}
                />
              </label>

              <div className="flex items-start gap-2.5 rounded-sm border bg-muted/40 p-3">
                <ShieldCheckIcon className="mt-0.5 size-4 shrink-0 text-blue-600 dark:text-blue-400" />
                <span className="font-sans text-sm text-muted-foreground">
                  Tautan berlaku <strong>15 menit</strong> dan hanya dapat
                  dipakai satu kali demi menjaga keamanan RBAC workspace.
                </span>
              </div>

              <ButtonPrimary
                className="w-full gap-2 py-2.5"
                disabled={mengirim}
                type="submit"
              >
                <SparklesIcon className="size-4" />
                <span>{mengirim ? 'Mengirim…' : 'Kirim Magic Link'}</span>
              </ButtonPrimary>
            </form>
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
