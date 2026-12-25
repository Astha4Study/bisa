import { useEffect, useState } from 'react';
import { LoginScreen } from '@/screens/LoginScreen';
import { SelectRoleScreen } from '@/screens/SelectRoleScreen';
import { Workspace } from '@/screens/Workspace';
import type { RoleSetupInput } from '@/lib/auth';
import type { Role } from '@/lib/rbac';

type Tahap = 'login' | 'select-role' | 'workspace';

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? '';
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
  const [tahap, setTahap] = useState<Tahap>('login');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('owner');
  const [namaUsaha, setNamaUsaha] = useState('Warung Bakso Berkah');

  function handleLogin(nextEmail: string) {
    setEmail(nextEmail);
    setTahap('select-role');
  }

  function handleRole(next: Role, data: RoleSetupInput) {
    setRole(next);
    if (data.namaUsaha) setNamaUsaha(data.namaUsaha);
    setTahap('workspace');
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
        const response = await fetch(`${API_BASE}/api/v1/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const payload = (await response.json()) as {
          success?: boolean;
          data?: { user?: { email?: string; name?: string }; role?: { name?: string } };
        };
        const user = payload.data?.user;
        const roleName = payload.data?.role?.name;
        if (user?.email) setEmail(user.email);
        if (roleName === 'admin' || roleName === 'owner' || roleName === 'staff') {
          setRole(roleName);
        }
      } catch {
        // Token tetap disimpan; verifikasi bisa diulang saat request api.
      }
      setTahap('workspace');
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

  if (tahap === 'login') {
    return <LoginScreen onGoogleLogin={handleGoogleLogin} onSuccess={handleLogin} />;
  }

  if (tahap === 'select-role') {
    return <SelectRoleScreen email={email} onSuccess={handleRole} />;
  }

  return <Workspace namaUsaha={namaUsaha} role={role} />;
}
