import { createFileRoute, useNavigate } from '@tanstack/react-router';
import {
  ArrowRightIcon,
  EyeIcon,
  EyeOffIcon,
  MailIcon,
  UserPlusIcon,
} from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import LoginIllustration from '@/assets/illustration/login-illustration.png';
import LoginIllustrationMobile from '@/assets/illustration/login-illustration-mobile.png';
import GoogleLogo from '@/assets/svg/google.svg';
import { DesktopAuthResult } from '@/components/desktop-auth-result';
import { Logo } from '@/components/icon';
import { Link } from '@/components/link';
import { ButtonPrimary, ButtonSecondary } from '@/components/pixel-button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import {
  ApiError,
  clearSession,
  desktopAuthUrl,
  getSession,
  getToken,
  googleAuthUrl,
  landingPathFor,
  login,
} from '@/lib/auth';

export const Route = createFileRoute('/_auth/login/')({
  component: RouteComponent,
});

function RouteComponent() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [sandi, setSandi] = useState('');
  const [tampilkanSandi, setTampilkanSandi] = useState(false);
  const [ingatSaya, setIngatSaya] = useState(true);
  const [galat, setGalat] = useState<string | null>(() => {
    const error = new URLSearchParams(window.location.search).get('error');
    if (!error) return null;
    if (error === 'email_registered') {
      return 'Email ini sudah terdaftar. Gunakan email lain untuk bergabung, atau masuk dengan akun yang ada.';
    }
    if (error === 'invite_invalid') {
      return 'Link undangan tidak valid atau sudah kedaluwarsa. Minta link baru dari pemilik usaha.';
    }
    if (error === 'invite_email_mismatch') {
      return 'Email Google Anda tidak cocok dengan email yang diundang.';
    }
    if (error === 'account_inactive') {
      return 'Akun Anda sedang dinonaktifkan. Hubungi pemilik usaha.';
    }
    if (error === 'google_denied') {
      return 'Masuk dengan Google dibatalkan.';
    }
    return 'Masuk dengan Google gagal. Silakan coba lagi.';
  });
  const [memproses, setMemproses] = useState(false);
  const [sesiTerkirim, setSesiTerkirim] = useState(false);
  const desktop =
    new URLSearchParams(window.location.search).get('desktop') === '1';

  useEffect(() => {
    if (!desktop) return;
    const token = getToken();
    if (!token) return;
    let batal = false;
    // Token lama bisa saja sudah di-logout dari desktop; verifikasi dulu
    // sebelum mengirim ulang ke aplikasi desktop.
    fetch('/api/v1/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => {
        if (batal) return;
        if (!res.ok) {
          clearSession();
          return;
        }
        setSesiTerkirim(true);
        window.location.href = desktopAuthUrl(token);
      })
      .catch(() => {
        if (!batal) clearSession();
      });
    return () => {
      batal = true;
    };
  }, [desktop]);

  const masuk = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setGalat(null);
    setMemproses(true);
    try {
      const session = await login(
        { email: email.trim(), password: sandi },
        ingatSaya,
      );
      if (desktop) {
        setSesiTerkirim(true);
        window.location.href = desktopAuthUrl(session.token);
        return;
      }
      await navigate({ to: landingPathFor(session) });
    } catch (error) {
      setMemproses(false);
      if (error instanceof ApiError) {
        setGalat(error.details?.[0]?.message ?? error.message);
        return;
      }
      setGalat('Tidak dapat menghubungi server. Pastikan API berjalan.');
    }
  };

  const keMagicLink = () => {
    const params = new URLSearchParams();
    if (desktop) params.set('desktop', '1');
    const query = params.toString();
    window.location.href = `/magic-link/request${query ? `?${query}` : ''}`;
  };

  if (sesiTerkirim) {
    const sesi = getSession();
    return (
      <DesktopAuthResult
        actionLabel="Kirim ulang ke desktop"
        footerLinkLabel="Ke Dashboard"
        footerLinkTo={sesi ? landingPathFor(sesi) : '/workspace'}
        footerMeta={`Workspace: ${sesi?.store?.name ?? 'BISA'}`}
        message="Sesi sudah dikirim ke BISA Desktop. Anda boleh menutup tab ini."
        onAction={() => {
          const token = getToken();
          if (token) window.location.href = desktopAuthUrl(token);
        }}
        status="success"
        tip={
          <>
            Jika browser menampilkan dialog{' '}
            <strong className="font-medium text-foreground">
              “Open BISA Desktop?”
            </strong>
            , centang{' '}
            <strong className="font-medium text-foreground">
              “Always allow...”
            </strong>{' '}
            lalu klik{' '}
            <strong className="font-medium text-foreground">
              “Open BISA Desktop”
            </strong>
            .
          </>
        }
        title="Berhasil login"
      />
    );
  }

  return (
    <main className="relative min-h-screen w-full overflow-hidden">
      <Link
        className="absolute top-4 right-4 z-20 inline-flex items-center sm:top-6 sm:right-6"
        to="/"
      >
        <Logo className="h-7" />
      </Link>

      <picture>
        <source media="(max-width: 767px)" srcSet={LoginIllustrationMobile} />
        <img
          alt="Ilustrasi pixel ruang tunggu BISA"
          className="pointer-events-none absolute right-0 bottom-0 h-auto w-full max-w-5xl object-contain object-bottom-right select-none md:w-[88%] [image-rendering:pixelated]"
          src={LoginIllustration}
        />
      </picture>

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-6xl items-center justify-center px-4 py-6 sm:px-6 lg:justify-start">
        <div className="flex w-full max-w-108 flex-col gap-4 rounded-lg border bg-card p-5 shadow-sm sm:p-6">
          <div className="flex flex-col gap-1.5">
            <h1 className="text-balance font-title text-2xl font-semibold tracking-tight text-foreground">
              Masuk ke Workspace BISA
            </h1>
            <p className="text-pretty font-sans text-sm text-muted-foreground">
              Pantau agen AI dan sinkronisasi kasir lokal Anda.
            </p>
          </div>

          {galat ? (
            <p
              className="rounded-sm border border-red-300 bg-red-50 px-3 py-2 font-sans text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
              role="alert"
            >
              {galat}
            </p>
          ) : null}

          <form className="flex flex-col gap-3" onSubmit={masuk}>
            {/* biome-ignore lint/a11y/noLabelWithoutControl: label membungkus komponen Input shadcn */}
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-xs text-foreground">
                Email Usaha
              </span>
              <Input
                className="h-11 rounded-sm bg-card px-3.5 font-sans text-sm"
                onChange={(event) => setEmail(event.target.value)}
                required
                type="email"
                value={email}
              />
            </label>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-xs text-foreground">
                  Kata Sandi
                </span>
                <Link
                  className="font-sans text-sm text-blue-600 hover:underline dark:text-blue-400"
                  to="/login"
                >
                  Lupa sandi?
                </Link>
              </div>
              <div className="relative">
                {/* biome-ignore lint/a11y/noLabelWithoutControl: label membungkus komponen Input shadcn */}
                <label className="block">
                  <span className="sr-only">Kata Sandi</span>
                  <Input
                    className="h-11 rounded-sm bg-card pr-10 pl-3.5 font-sans text-sm"
                    onChange={(event) => setSandi(event.target.value)}
                    required
                    type={tampilkanSandi ? 'text' : 'password'}
                    value={sandi}
                  />
                </label>
                <button
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground transition-colors hover:text-foreground"
                  onClick={() => setTampilkanSandi((prev) => !prev)}
                  type="button"
                >
                  {tampilkanSandi ? (
                    <EyeOffIcon className="size-4" />
                  ) : (
                    <EyeIcon className="size-4" />
                  )}
                  <span className="sr-only">
                    {tampilkanSandi
                      ? 'Sembunyikan kata sandi'
                      : 'Tampilkan kata sandi'}
                  </span>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              {/* biome-ignore lint/a11y/noLabelWithoutControl: label membungkus komponen Checkbox shadcn */}
              <label className="inline-flex cursor-pointer items-center gap-2">
                <Checkbox
                  checked={ingatSaya}
                  className="data-checked:border-blue-600 data-checked:bg-blue-600 data-checked:text-white dark:data-checked:bg-blue-600"
                  onCheckedChange={(nilai) => setIngatSaya(nilai === true)}
                />
                <span className="font-sans text-sm text-muted-foreground">
                  Ingat saya
                </span>
              </label>
              <span className="font-label text-xs text-muted-foreground">
                RBAC Aktif
              </span>
            </div>

            <ButtonPrimary
              className="w-full gap-2 py-2.5"
              disabled={memproses}
              type="submit"
            >
              <span>{memproses ? 'Memproses…' : 'Masuk ke Workspace'}</span>
              <ArrowRightIcon className="size-4" />
            </ButtonPrimary>
          </form>

          <div className="flex items-center gap-2">
            <div className="h-px flex-1 bg-border" />
            <span className="font-label text-xs text-muted-foreground">
              atau
            </span>
            <div className="h-px flex-1 bg-border" />
          </div>

          <ButtonSecondary
            className="w-full gap-2.5 py-2.5"
            onClick={() => {
              window.location.href = googleAuthUrl(desktop);
            }}
          >
            <img
              alt="Logo Google"
              className="size-4.5 shrink-0"
              src={GoogleLogo}
            />
            <span>Masuk dengan Google</span>
          </ButtonSecondary>

          <ButtonSecondary
            className="w-full gap-2.5 py-2.5"
            onClick={keMagicLink}
            type="button"
          >
            <MailIcon className="size-4 shrink-0" />
            <span>Masuk dengan Magic Link</span>
          </ButtonSecondary>

          <div className="flex items-center justify-between gap-3 rounded-md border bg-muted/40 p-3.5">
            <div className="flex flex-col">
              <span className="font-label text-xs text-foreground">
                Belum punya akun?
              </span>
              <span className="font-sans text-sm text-muted-foreground">
                Mulai gratis untuk UMKM Anda
              </span>
            </div>
            <ButtonSecondary className="shrink-0 gap-1.5" to="/register">
              <UserPlusIcon className="size-4" />
              Daftar
            </ButtonSecondary>
          </div>
        </div>
      </div>
    </main>
  );
}
