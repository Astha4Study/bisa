import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { ArrowRightIcon, EyeIcon, EyeOffIcon, MailIcon } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import RegisterIllustration from '@/assets/illustration/register-illustration.png';
import RegisterIllustrationMobile from '@/assets/illustration/register-illustration-mobile.png';
import GoogleLogo from '@/assets/svg/google.svg';
import { Logo } from '@/components/icon';
import { Link } from '@/components/link';
import { ButtonPrimary, ButtonSecondary } from '@/components/pixel-button';
import { Input } from '@/components/ui/input';
import {
  ApiError,
  getSession,
  googleAuthUrl,
  landingPathFor,
  logout,
  register,
} from '@/lib/auth';

export const Route = createFileRoute('/_auth/register/')({
  component: RouteComponent,
});

function RouteComponent() {
  const navigate = useNavigate();
  const inviteToken =
    new URLSearchParams(window.location.search).get('invite') ?? '';
  const inviteEmail =
    new URLSearchParams(window.location.search).get('email') ?? '';
  const isInvite = inviteToken.length > 0;
  const [nama, setNama] = useState('');
  const [email, setEmail] = useState(inviteEmail);
  const [sandi, setSandi] = useState('');
  const [tampilkanSandi, setTampilkanSandi] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [memproses, setMemproses] = useState(false);
  const [sudahKeluar, setSudahKeluar] = useState(false);
  const sesi = getSession();
  const masukSebagaiPemilik =
    isInvite && !sudahKeluar && sesi?.role?.name === 'owner';

  const keluarDulu = async () => {
    setMemproses(true);
    try {
      await logout();
    } catch {
      // Sesi lokal sudah dibersihkan oleh logout(); lanjutkan ke form undangan.
    } finally {
      setSudahKeluar(true);
      setMemproses(false);
    }
  };

  const daftar = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setGalat(null);

    if (nama.trim().length < 2) {
      setGalat('Nama minimal 2 karakter.');
      return;
    }
    if (sandi.length < 8) {
      setGalat('Kata sandi minimal 8 karakter.');
      return;
    }

    setMemproses(true);
    try {
      const result = await register({
        name: nama.trim(),
        email: email.trim(),
        password: sandi,
        role: isInvite ? 'staff' : 'owner',
        invite_code: isInvite ? inviteToken : undefined,
      });
      if (result.status === 'verification') {
        window.location.href = `/verify-email?${new URLSearchParams({ email: result.email }).toString()}`;
        return;
      }
      await navigate({ to: landingPathFor(result.session) });
    } catch (error) {
      setMemproses(false);
      if (error instanceof ApiError) {
        if (error.code === 'EMAIL_TAKEN') {
          setGalat(
            'Email ini sudah terdaftar. Gunakan email lain untuk bergabung, atau masuk dengan akun yang ada.',
          );
          return;
        }
        if (error.code === 'INVITE_CODE_INVALID') {
          setGalat(
            'Link undangan tidak valid atau sudah kedaluwarsa. Minta link baru dari pemilik usaha.',
          );
          return;
        }
        if (error.code === 'INVITE_EMAIL_MISMATCH') {
          setGalat('Email tidak cocok dengan email yang diundang.');
          return;
        }
        setGalat(error.details?.[0]?.message ?? error.message);
        return;
      }
      setGalat('Tidak dapat menghubungi server. Pastikan API berjalan.');
    }
  };

  const keMagicLink = () => {
    window.location.href = '/magic-link/request';
  };

  return (
    <main className="relative min-h-screen w-full overflow-hidden">
      <Link
        className="absolute top-4 right-4 z-20 inline-flex items-center sm:top-6 sm:right-6"
        to="/"
      >
        <Logo className="h-7" />
      </Link>

      <picture>
        <source
          media="(max-width: 767px)"
          srcSet={RegisterIllustrationMobile}
        />
        <img
          alt="Ilustrasi pixel register BISA"
          className="pointer-events-none absolute right-0 bottom-0 h-auto w-full max-w-5xl object-contain object-bottom-right select-none md:w-[88%] [image-rendering:pixelated]"
          src={RegisterIllustration}
        />
      </picture>

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-6xl items-center justify-center px-4 py-6 sm:px-6 lg:justify-start">
        <div className="flex w-full max-w-108 flex-col gap-4 rounded-lg border bg-card p-5 shadow-sm sm:p-6">
          {masukSebagaiPemilik ? (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <h1 className="text-balance font-title text-2xl font-semibold tracking-tight text-foreground">
                  Masih masuk sebagai pemilik usaha
                </h1>
                <p className="text-pretty font-sans text-sm text-muted-foreground">
                  Link undangan ini untuk akun staf baru. Keluar dulu dari akun
                  pemilik, atau buka link ini di browser lain dengan akun yang
                  diundang.
                </p>
              </div>
              <ButtonPrimary
                className="w-full"
                disabled={memproses}
                onClick={() => void keluarDulu()}
                type="button"
              >
                {memproses ? 'Keluar…' : 'Keluar dari akun pemilik'}
              </ButtonPrimary>
              <ButtonSecondary className="w-full" to="/workspace">
                Kembali ke Beranda
              </ButtonSecondary>
            </div>
          ) : (
            <>
              <div className="flex flex-col gap-1.5">
                <h1 className="text-balance font-title text-2xl font-semibold tracking-tight text-foreground">
                  {isInvite ? 'Terima Undangan Staf' : 'Buat Akun BISA'}
                </h1>
                <p className="text-pretty font-sans text-sm text-muted-foreground">
                  {isInvite
                    ? 'Anda diundang bergabung sebagai staf. Buat akun dengan email yang diundang.'
                    : 'Buat akun pemilik usaha. Setelah daftar, lengkapi data usaha Anda.'}
                </p>
              </div>

              <ButtonSecondary
                className="w-full gap-2.5 py-2.5"
                onClick={() => {
                  window.location.href = googleAuthUrl(
                    false,
                    isInvite ? inviteToken : undefined,
                  );
                }}
              >
                <img
                  alt="Logo Google"
                  className="size-4.5 shrink-0"
                  src={GoogleLogo}
                />
                <span>Lanjutkan dengan Google</span>
              </ButtonSecondary>

              <ButtonSecondary
                className="w-full gap-2.5 py-2.5"
                onClick={keMagicLink}
                type="button"
              >
                <MailIcon className="size-4 shrink-0" />
                <span>Masuk dengan Magic Link</span>
              </ButtonSecondary>

              <div className="flex items-center gap-2">
                <div className="h-px flex-1 bg-border" />
                <span className="font-label text-xs text-muted-foreground">
                  atau daftar dengan email
                </span>
                <div className="h-px flex-1 bg-border" />
              </div>

              {galat ? (
                <p
                  className="rounded-sm border border-red-300 bg-red-50 px-3 py-2 font-sans text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
                  role="alert"
                >
                  {galat}
                </p>
              ) : null}

              <form className="flex flex-col gap-3" onSubmit={daftar}>
                {/* biome-ignore lint/a11y/noLabelWithoutControl: label membungkus komponen Input shadcn */}
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-xs text-foreground">
                    Nama Lengkap
                  </span>
                  <Input
                    className="h-11 rounded-sm bg-card px-3.5 font-sans text-sm"
                    maxLength={100}
                    minLength={2}
                    onChange={(event) => setNama(event.target.value)}
                    placeholder="Contoh: Budi Santoso"
                    required
                    type="text"
                    value={nama}
                  />
                </label>

                {/* biome-ignore lint/a11y/noLabelWithoutControl: label membungkus komponen Input shadcn */}
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-xs text-foreground">
                    Email Aktif
                  </span>
                  <Input
                    className="h-11 rounded-sm bg-card px-3.5 font-sans text-sm"
                    maxLength={254}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="nama@usaha.id"
                    readOnly={isInvite && inviteEmail.length > 0}
                    required
                    type="email"
                    value={email}
                  />
                </label>

                <div className="flex flex-col gap-1.5">
                  <span className="font-label text-xs text-foreground">
                    Kata Sandi
                  </span>
                  <div className="relative">
                    {/* biome-ignore lint/a11y/noLabelWithoutControl: label membungkus komponen Input shadcn */}
                    <label className="block">
                      <span className="sr-only">Kata Sandi</span>
                      <Input
                        className="h-11 rounded-sm bg-card pr-10 pl-3.5 font-sans text-sm"
                        maxLength={72}
                        minLength={8}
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
                  <span className="font-sans text-xs text-muted-foreground">
                    Minimal 8 karakter.
                  </span>
                </div>

                <ButtonPrimary
                  className="w-full gap-2 py-2.5"
                  disabled={memproses}
                  type="submit"
                >
                  <span>
                    {memproses
                      ? 'Memproses…'
                      : isInvite
                        ? 'Terima Undangan'
                        : 'Daftar sebagai Pemilik Usaha'}
                  </span>
                  <ArrowRightIcon className="size-4" />
                </ButtonPrimary>
              </form>

              {!isInvite ? (
                <p className="text-center font-sans text-xs text-muted-foreground">
                  Mendapat link undangan dari pemilik usaha? Buka link tersebut
                  untuk bergabung sebagai staf.
                </p>
              ) : (
                <p className="text-center font-sans text-xs text-muted-foreground">
                  Belum punya link undangan?{' '}
                  <Link
                    className="text-blue-600 underline dark:text-blue-400"
                    to="/register"
                  >
                    Daftar sebagai pemilik usaha
                  </Link>
                </p>
              )}

              <div className="flex items-center justify-between gap-3 rounded-md border bg-muted/40 p-3.5">
                <span className="font-sans text-sm text-muted-foreground">
                  Sudah punya akun BISA?
                </span>
                <ButtonSecondary className="shrink-0" to="/login">
                  Masuk
                </ButtonSecondary>
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
