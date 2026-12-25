import { EyeIcon, EyeOffIcon } from 'lucide-react';
import { useState } from 'react';
import loginIllustration from '@/assets/illustration/login-illustration.png';
import { Logo } from '@/components/logo';
import { ButtonPrimary } from '@/components/pixel-button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { validateLogin } from '@/lib/auth';

interface LoginScreenProps {
  onSuccess: (email: string) => void;
}

export function LoginScreen({ onSuccess }: LoginScreenProps) {
  const [email, setEmail] = useState('');
  const [sandi, setSandi] = useState('');
  const [tampilkanSandi, setTampilkanSandi] = useState(false);
  const [ingatSaya, setIngatSaya] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const hasil = validateLogin({ email, password: sandi });
    setErrors(hasil);
    if (Object.keys(hasil).length === 0) {
      onSuccess(email.trim());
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

            <ButtonPrimary className="w-full" type="submit">
              Masuk
            </ButtonPrimary>
          </form>

          <p className="font-sans text-xs text-muted-foreground">
            Sesi, pairing perangkat, dan guard peran aktif setelah terhubung ke
            Backend &amp; Governance.
          </p>
        </div>
      </div>
    </div>
  );
}
