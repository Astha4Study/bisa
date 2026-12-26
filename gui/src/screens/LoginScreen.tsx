import { EyeIcon, EyeOffIcon } from 'lucide-react';
import { useState } from 'react';
import loginIllustration from '@/assets/illustration/login-illustration.png';
import { Logo } from '@/components/logo';
import { ButtonPrimary } from '@/components/pixel-button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { validateLogin } from '@/lib/auth';
import { type ApiSession, isTauriRuntime, loginRequest, storeSession } from '@/lib/api';

interface LoginScreenProps {
  onSuccess: (email: string, session?: ApiSession) => void;
  onGoogleLogin?: () => void;
  onGuest?: () => void;
}

export function LoginScreen({ onSuccess, onGoogleLogin, onGuest }: LoginScreenProps) {
  const [email, setEmail] = useState('');
  const [sandi, setSandi] = useState('');
  const [tampilkanSandi, setTampilkanSandi] = useState(false);
  const [ingatSaya, setIngatSaya] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const hasil = validateLogin({ email, password: sandi });
    setErrors(hasil);
    if (Object.keys(hasil).length > 0) return;

    if (!isTauriRuntime()) {
      onSuccess(email.trim());
      return;
    }

    try {
      const session = await loginRequest(email.trim(), sandi);
      storeSession(session);
      onSuccess(email.trim(), session);
    } catch (error) {
      setErrors({
        form: error instanceof Error ? error.message : 'Gagal masuk ke server.',
      });
    }
  }

  return (
    <div className="bg-grid relative flex min-h-screen items-center justify-center p-6">
      <div className="absolute top-6 right-8 flex items-center gap-3">
        <Logo className="h-8" />
      </div>

      <div className="grid w-full max-w-5xl overflow-hidden rounded-xl border bg-card shadow-sm md:grid-cols-2">
        <div className="relative hidden flex-col justify-between bg-muted/40 p-8 md:flex">
          <div className="flex flex-col gap-2">
            <span className="font-label text-xs text-muted-foreground">
              BISA Desktop • Frontend (Users)
            </span>
            <p className="font-title text-2xl font-semibold tracking-tight text-foreground">
              Otomasi penjualan &amp; operasional UMKM, terhubung ke Backend &amp;
              Governance.
            </p>
            <p className="font-sans text-sm text-muted-foreground">
              Data lokal tetap di perangkat Anda. Aksi berisiko dijeda di Approval
              Gate.
            </p>
          </div>
          <div className="flex min-h-0 flex-1 items-end justify-center">
            <img
              alt="Ilustrasi pixel pemilik UMKM memakai BISA Desktop"
              className="pixelated max-h-full max-w-full object-contain"
              src={loginIllustration}
            />
          </div>
        </div>

        <div className="flex flex-col gap-6 p-8">
          <div className="flex flex-col gap-1">
            <h1 className="font-title text-2xl font-semibold tracking-tight text-foreground">
              Masuk ke BISA Desktop
            </h1>
            <p className="font-sans text-sm text-muted-foreground">
              Gunakan akun yang sama dengan Web Dashboard.
            </p>
          </div>

          <form className="flex flex-col gap-4" noValidate onSubmit={handleSubmit}>
            <div className="flex flex-col gap-1.5">
              <label
                className="font-label text-xs text-muted-foreground"
                htmlFor="login-email"
              >
                Email
              </label>
              <Input
                autoComplete="email"
                id="login-email"
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@usaha.id"
                type="email"
                value={email}
              />
              {errors.email ? (
                <span className="font-sans text-xs text-red-600 dark:text-red-400">
                  {errors.email}
                </span>
              ) : null}
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                className="font-label text-xs text-muted-foreground"
                htmlFor="login-sandi"
              >
                Kata sandi
              </label>
              <div className="relative">
                <Input
                  autoComplete="current-password"
                  className="pr-10"
                  id="login-sandi"
                  onChange={(e) => setSandi(e.target.value)}
                  placeholder="••••••••"
                  type={tampilkanSandi ? 'text' : 'password'}
                  value={sandi}
                />
                <button
                  aria-label={
                    tampilkanSandi ? 'Sembunyikan sandi' : 'Tampilkan sandi'
                  }
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
                  onClick={() => setTampilkanSandi((v) => !v)}
                  type="button"
                >
                  {tampilkanSandi ? (
                    <EyeOffIcon className="size-4" />
                  ) : (
                    <EyeIcon className="size-4" />
                  )}
                </button>
              </div>
              {errors.password ? (
                <span className="font-sans text-xs text-red-600 dark:text-red-400">
                  {errors.password}
                </span>
              ) : null}
            </div>

            <div className="flex items-center justify-between">
              <Checkbox
                checked={ingatSaya}
                id="ingat-saya"
                label="Ingat saya"
                onChange={(e) => setIngatSaya(e.target.checked)}
              />
              <span className="font-label text-xs text-muted-foreground">
                Lupa sandi? Hubungi Admin
              </span>
            </div>

            {errors.form ? (
              <span className="font-sans text-xs text-red-600 dark:text-red-400" role="alert">
                {errors.form}
              </span>
            ) : null}

            <ButtonPrimary className="w-full" type="submit">
              Masuk
            </ButtonPrimary>
          </form>

          <div className="flex items-center gap-3">
            <span className="h-px flex-1 bg-border" />
            <span className="font-label text-xs text-muted-foreground">atau</span>
            <span className="h-px flex-1 bg-border" />
          </div>

          <button
            className="inline-flex w-full items-center justify-center gap-2.5 rounded-sm border bg-surface px-4 py-2.5 font-sans text-sm font-medium text-foreground transition-colors hover:bg-muted"
            onClick={onGoogleLogin}
            type="button"
          >
            <svg aria-hidden="true" className="size-4" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z" />
              <path fill="#FBBC05" d="M5.84 14.1A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.44.34-2.1V7.06H2.18A11 11 0 0 0 1 12c0 1.78.43 3.46 1.18 4.94l3.66-2.84Z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38Z" />
            </svg>
            <span>Masuk dengan Google</span>
          </button>

          {onGuest ? (
            <button
              className="font-sans text-xs text-muted-foreground underline-offset-4 transition hover:text-foreground hover:underline"
              onClick={onGuest}
              type="button"
            >
              Lihat sebagai tamu tanpa masuk
            </button>
          ) : null}

          <p className="font-sans text-xs text-muted-foreground">
            Sesi, pairing perangkat, dan guard peran aktif setelah terhubung ke
            Backend &amp; Governance.
          </p>
        </div>
      </div>
    </div>
  );
}
