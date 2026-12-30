import { useEffect, useRef, useState } from 'react';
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
import { sinkronkanDesktopKeServer } from '@/lib/desktop-sync-bridge';
import { LoginProgress, type LoginStep } from '@/screens/LoginProgress';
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

async function daftarkanPerangkatDesktop(): Promise<void> {
  let nama = namaPerangkatDesktop();
  if (typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window) {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      const host = (await invoke<string>('get_device_name')).trim();
      if (host) nama = host;
    } catch {
      // pakai nama cadangan bila command gagal
    }
  }
  await registerDeviceRequest(nama, 'desktop').catch(() => undefined);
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
  const [loginStep, setLoginStep] = useState<LoginStep>('membuka');
  const masukTimer = useRef<number | null>(null);

  function bersihkanTimerLogin() {
    if (masukTimer.current !== null) {
      window.clearTimeout(masukTimer.current);
      masukTimer.current = null;
    }
  }

  useEffect(() => bersihkanTimerLogin, []);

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
          void daftarkanPerangkatDesktop();
          void sinkronkanDesktopKeServer();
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
      bersihkanTimerLogin();
      setGalat('');
      setTampilan('menunggu');
      setLoginStep('memverifikasi');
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
        setLoginStep('terhubung');
        await daftarkanPerangkatDesktop();
        void sinkronkanDesktopKeServer();
        masukTimer.current = window.setTimeout(() => {
          masukTimer.current = null;
          setTampilan('workspace');
        }, 450);
      } catch {
        clearSession();
        setGalat(
          'Token login tidak valid atau kedaluwarsa. Silakan buka ulang halaman login.',
        );
        setLoginStep('menunggu');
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
    bersihkanTimerLogin();
    setGalat('');
    setTampilan('menunggu');
    setLoginStep('membuka');
    try {
      const { openUrl } = await import('@tauri-apps/plugin-opener');
      await openUrl(WEB_LOGIN_URL);
      setLoginStep((prev) => (prev === 'membuka' ? 'menunggu' : prev));
    } catch {
      setGalat('Tidak dapat membuka browser. Jalankan ulang atau buka manual.');
      setLoginStep('menunggu');
    }
  }

  async function handleLogout() {
    bersihkanTimerLogin();
    await logoutRequest().catch(() => undefined);
    clearSession();
    setSession(null);
    setTampilan('workspace');
  }

  function handleStoreUpdated(store: ApiSession['store']) {
    if (!session) return;
    const next = { ...session, store };
    storeSession(next);
    setSession(next);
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
      <LoginProgress
        galat={galat}
        onCancel={() => {
          bersihkanTimerLogin();
          setGalat('');
          setTampilan('workspace');
        }}
        onOpenAgain={() => void bukaLoginBrowser()}
        step={loginStep}
      />
    );
  }

  const role = session ? normaliseRole(session.role?.name) : 'guest';
  const namaUsaha = session?.store?.name || 'Warung Bakso Berkah';

  return (
    <Workspace
      namaUsaha={namaUsaha}
      onLogin={() => void bukaLoginBrowser()}
      onLogout={handleLogout}
      onStoreUpdated={handleStoreUpdated}
      role={role}
      session={session}
    />
  );
}
