import { useEffect, useState } from 'react';
import { Logo } from '@/components/logo';
import { ButtonPrimary, ButtonSecondary } from '@/components/pixel-button';
import {
  type ApiSession,
  clearSession,
  getStoredSession,
  getToken,
  isTauriRuntime,
  logoutRequest,
  meRequest,
  meWithToken,
  normaliseRole,
  registerDeviceRequest,
  storeSession,
} from '@/lib/api';
import { LoginScreen } from '@/screens/LoginScreen';
import { Workspace } from '@/screens/Workspace';

export const WEB_LOGIN_URL =
  (import.meta.env.VITE_WEB_URL as string | undefined) ??
  'http://localhost:5173/login?desktop=1';

type Tampilan = 'workspace' | 'login' | 'menunggu';

function namaPerangkatDesktop(): string {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const os = /Windows/i.test(ua)
    ? 'Windows'
    : /Mac/i.test(ua)
      ? 'macOS'
      : /Linux/i.test(ua)
        ? 'Linux'
        : 'Desktop';
  return `BISA Desktop • ${os}`;
}

function extractToken(urls: string[]): string | null {
  for (const raw of urls) {
    try {
      const token = new URL(raw).searchParams.get('token');
      if (token) return token;
    } catch {
      // bukan URL valid, abaikan
    }
  }
  return null;
}

export function App() {
  const [session, setSession] = useState<ApiSession | null>(null);
  const [tampilan, setTampilan] = useState<Tampilan>('workspace');
  const [galat, setGalat] = useState('');

  useEffect(() => {
    const token = getToken();
    if (!token) return;
    let aktif = true;
    meRequest()
      .then((me) => {
        if (!aktif) return;
        const stored = getStoredSession();
        const fresh: ApiSession = {
          token,
          expires_at: stored?.expires_at,
          user: me.user,
          store: me.store,
          role: me.role,
        };
        storeSession(fresh);
        setSession(fresh);
        if (isTauriRuntime()) {
          void registerDeviceRequest(namaPerangkatDesktop(), 'desktop').catch(
            () => undefined,
          );
        }
      })
      .catch(() => {
        clearSession();
      });
    return () => {
      aktif = false;
    };
  }, []);

  useEffect(() => {
    if (!isTauriRuntime()) return;
    let disposed = false;
    let unlisten: (() => void) | undefined;

    async function terimaToken(token: string) {
      try {
        const me = await meWithToken(token);
        const next: ApiSession = {
          token,
          user: me.user,
          store: me.store,
          role: me.role,
        };
        storeSession(next);
        setSession(next);
        setGalat('');
        setTampilan('workspace');
        void registerDeviceRequest(namaPerangkatDesktop(), 'desktop').catch(
          () => undefined,
        );
      } catch {
        clearSession();
        setGalat(
          'Token login tidak valid atau kedaluwarsa. Silakan buka ulang halaman login.',
        );
        setTampilan('menunggu');
      }
    }

    (async () => {
      const { onOpenUrl, getCurrent } = await import(
        '@tauri-apps/plugin-deep-link'
      );
      if (disposed) return;
      unlisten = await onOpenUrl((urls) => {
        const token = extractToken(urls);
        if (token) void terimaToken(token);
      });
      const current = await getCurrent();
      const token = current ? extractToken(current) : null;
      if (token) void terimaToken(token);
    })();

    return () => {
      disposed = true;
      unlisten?.();
    };
  }, []);

  async function bukaLoginBrowser() {
    if (!isTauriRuntime()) {
      setTampilan('login');
      return;
    }
    setGalat('');
    setTampilan('menunggu');
    try {
      const { openUrl } = await import('@tauri-apps/plugin-opener');
      await openUrl(WEB_LOGIN_URL);
    } catch {
      setGalat('Tidak dapat membuka browser. Jalankan ulang atau buka manual.');
    }
  }

  async function handleLogout() {
    await logoutRequest().catch(() => undefined);
    clearSession();
    setSession(null);
    setTampilan('workspace');
  }

  if (tampilan === 'login') {
    return (
      <LoginScreen
        onGuest={() => setTampilan('workspace')}
        onSuccess={(next) => {
          storeSession(next);
          setSession(next);
          setTampilan('workspace');
        }}
      />
    );
  }

  if (tampilan === 'menunggu') {
    return (
      <div className="bg-grid flex min-h-screen items-center justify-center px-4 py-8 sm:py-10">
        <div className="flex w-full max-w-md flex-col items-center gap-3 rounded-lg border bg-card p-5 text-center shadow-sm sm:p-6">
          <Logo />
          <h1 className="font-title text-fluid-page font-semibold tracking-tight text-foreground">
            Menunggu login di browser…
          </h1>
          <p className="font-sans text-sm text-muted-foreground">
            Selesaikan login di halaman web BISA yang terbuka di browser. Setelah
            berhasil, sesi akan otomatis dikirim kembali ke aplikasi desktop ini.
          </p>
          {galat ? (
            <p
              className="rounded-sm border border-red-300 bg-red-50 px-3 py-2 font-sans text-xs text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300"
              role="alert"
            >
              {galat}
            </p>
          ) : null}
          <div className="mt-1 flex w-full flex-col gap-2">
            <ButtonPrimary
              className="w-full"
              onClick={() => void bukaLoginBrowser()}
              type="button"
            >
              Buka ulang halaman login
            </ButtonPrimary>
            <ButtonSecondary
              className="w-full"
              onClick={() => setTampilan('workspace')}
              type="button"
            >
              Batalkan
            </ButtonSecondary>
          </div>
        </div>
      </div>
    );
  }

  const role = session ? normaliseRole(session.role?.name) : 'guest';
  const namaUsaha = session?.store?.name || 'Warung Bakso Berkah';

  return (
    <Workspace
      namaUsaha={namaUsaha}
      onLogin={() => void bukaLoginBrowser()}
      onLogout={handleLogout}
      role={role}
      session={session}
    />
  );
}
