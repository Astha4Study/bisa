import { useEffect, useState } from 'react';
import {
  type ApiSession,
  clearSession,
  getStoredSession,
  getToken,
  logoutRequest,
  meRequest,
  normaliseRole,
  storeSession,
} from '@/lib/api';
import { LoginScreen } from '@/screens/LoginScreen';
import { Workspace } from '@/screens/Workspace';

export function App() {
  const [session, setSession] = useState<ApiSession | null>(null);
  const [tampilan, setTampilan] = useState<'workspace' | 'login'>('workspace');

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
      })
      .catch(() => {
        clearSession();
      });
    return () => {
      aktif = false;
    };
  }, []);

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

  const role = session ? normaliseRole(session.role?.name) : 'guest';
  const namaUsaha = session?.store?.name || 'Warung Bakso Berkah';

  return (
    <Workspace
      namaUsaha={namaUsaha}
      onLogin={() => setTampilan('login')}
      onLogout={handleLogout}
      role={role}
      session={session}
    />
  );
}
