import { EyeIcon, EyeOffIcon, LockKeyholeIcon } from 'lucide-react';
import { useState } from 'react';
import { Logo } from '@/components/logo';
import { ButtonPrimary, ButtonSecondary } from '@/components/pixel-button';
import { Input } from '@/components/ui/input';
import { type ApiSession, loginRequest } from '@/lib/api';

interface LoginScreenProps {
  onSuccess: (session: ApiSession) => void;
  onGuest?: () => void;
}

export function LoginScreen({ onSuccess, onGuest }: LoginScreenProps) {
  const [email, setEmail] = useState('');
  const [sandi, setSandi] = useState('');
  const [tampilkan, setTampilkan] = useState(false);
  const [galat, setGalat] = useState('');
  const [memuat, setMemuat] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setGalat('');
    if (!email.trim() || !sandi) {
      setGalat('Email dan kata sandi wajib diisi.');
      return;
    }
    setMemuat(true);
    try {
      const session = await loginRequest(email.trim(), sandi);
      onSuccess(session);
    } catch (error) {
      setGalat(
        error instanceof Error ? error.message : 'Gagal terhubung ke server.',
      );
    } finally {
      setMemuat(false);
    }
  }

  return (
    <div className="bg-grid flex min-h-screen items-center justify-center px-4 py-8 sm:py-10">
      <div className="w-full max-w-sm rounded-lg border bg-card p-5 shadow-sm sm:p-6">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <Logo />
          <h1 className="font-title text-fluid-page font-semibold tracking-tight text-foreground">
            Masuk ke BISA Desktop
          </h1>
          <p className="font-sans text-xs text-muted-foreground">
            Terhubung ke backend BISA yang sama dengan versi web.
          </p>
        </div>

        <form className="flex flex-col gap-4" onSubmit={submit}>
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
              placeholder="owner@example.com"
              type="email"
              value={email}
            />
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
                type={tampilkan ? 'text' : 'password'}
                value={sandi}
              />
              <button
                aria-label={
                  tampilkan ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'
                }
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-muted-foreground transition hover:text-foreground"
                onClick={() => setTampilkan((v) => !v)}
                type="button"
              >
                {tampilkan ? (
                  <EyeOffIcon className="size-4" />
                ) : (
                  <EyeIcon className="size-4" />
                )}
              </button>
            </div>
          </div>

          {galat ? (
            <p
              className="rounded-sm border border-red-300 bg-red-50 px-3 py-2 font-sans text-xs text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300"
              role="alert"
            >
              {galat}
            </p>
          ) : null}

          <ButtonPrimary className="w-full" disabled={memuat} type="submit">
            <LockKeyholeIcon className="size-4" />
            {memuat ? 'Menghubungkan…' : 'Masuk'}
          </ButtonPrimary>

          {onGuest ? (
            <ButtonSecondary className="w-full" onClick={onGuest} type="button">
              Kembali ke mode tamu
            </ButtonSecondary>
          ) : null}
        </form>
      </div>
    </div>
  );
}
