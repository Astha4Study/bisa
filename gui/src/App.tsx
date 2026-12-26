import { useEffect, useState } from 'react';
import {
  type ApiSession,
  clearSession,
  getToken as getStoredToken,
  getStoredSession,
  isTauriRuntime,
  meRequest,
  normaliseRole,
  storeSession,
} from '@/lib/api';
import type { PeranAktif, Role } from '@/lib/rbac';
import { LoginScreen } from '@/screens/LoginScreen';
import { SelectRoleScreen } from '@/screens/SelectRoleScreen';
import { Workspace } from '@/screens/Workspace';
import type { RoleSetupInput } from '@/lib/auth';

type Tahap = 'app' | 'login' | 'select-role';

const WEB_LOGIN_URL =
  (import.meta.env.VITE_WEB_URL as string | undefined) ??
  'http://localhost:5173/login?desktop=1';

function isTauri(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

function extractToken(urls: string[]): string | null {
  for (const raw of urls) {
    try {
      const token = new URL(raw).searchParams.get('token');
      if (token) return token;
    } catch {
      // ignore malformed urls
    }
  }
  return null;
}

export function App() {
  const [tahap, setTahap] = useState<Tahap>('app');
  const [email, setEmail] = useState('');
  const [peran, setPeran] = useState<PeranAktif>('guest');
  const [namaUsaha, setNamaUsaha] = useState('Warung Bakso Berkah');

  function handleLogin(nextEmail: string, session?: ApiSession) {
    setEmail(nextEmail);
    if (session) {
      setPeran(normaliseRole(session.role?.name));
      if (session.store?.name) setNamaUsaha(session.store.name);
      setTahap('app');
      return;
    }
    setTahap('select-role');
  }

  function handleRole(next: Role, data: RoleSetupInput) {
    setPeran(next);
    if (data.namaUsaha) setNamaUsaha(data.namaUsaha);
    setTahap('app');
  }

  function handleLogout() {
    clearSession();
    setPeran('guest');
    setEmail('');
    setTahap('app');
  }

  async function handleGoogleLogin() {
    if (isTauri()) {
      const { openUrl } = await import('@tauri-apps/plugin-opener');
      await openUrl(WEB_LOGIN_URL);
      return;
    }
    window.location.href = WEB_LOGIN_URL;
  }

  useEffect(() => {
    if (!isTauri()) return;

    async function acceptToken(token: string) {
      localStorage.setItem('bisa.session.token', token);
      try {
        const fresh = await meRequest();
        setEmail(fresh.user.email);
        setPeran(normaliseRole(fresh.role.name));
        if (fresh.store?.name) setNamaUsaha(fresh.store.name);
        storeSession({
          token,
          user: fresh.user,
          store: fresh.store,
          role: fresh.role,
        });
      } catch {
        // Token tetap disimpan; verifikasi bisa diulang saat request api.
      }
      setTahap('app');
    }

    let disposed = false;

    (async () => {
      const [{ onOpenUrl, getCurrent }] = await Promise.all([
        import('@tauri-apps/plugin-deep-link'),
      ]);
      const unlisten = await onOpenUrl((urls) => {
        const token = extractToken(urls);
        if (token) void acceptToken(token);
      });
      const current = await getCurrent();
      const token = current ? extractToken(current) : null;
      if (token) void acceptToken(token);
      if (disposed) unlisten?.();
    })();

    return () => {
      disposed = true;
    };
  }, []);

  useEffect(() => {
    if (!isTauriRuntime()) return;
    if (!getStoredToken()) return;
    const stored = getStoredSession();
    if (stored) {
      setEmail(stored.user?.email ?? '');
      setPeran(normaliseRole(stored.role?.name));
      if (stored.store?.name) setNamaUsaha(stored.store.name);
      setTahap('app');
    }
  }, []);

  if (tahap === 'login') {
    return (
      <LoginScreen
        onGoogleLogin={handleGoogleLogin}
        onGuest={() => setTahap('app')}
        onSuccess={handleLogin}
      />
    );
  }

  if (tahap === 'select-role') {
    return <SelectRoleScreen email={email} onSuccess={handleRole} />;
  }

  return (
    <Workspace
      namaUsaha={namaUsaha}
      onLogin={() => setTahap('login')}
      onLogout={handleLogout}
      role={peran}
    />
  );
}
