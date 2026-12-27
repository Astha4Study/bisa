import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useCallback, useEffect, useState } from 'react';
import { Logo } from '@/components/icon';
import { Link } from '@/components/link';
import { ButtonPrimary, ButtonSecondary } from '@/components/pixel-button';
import { getJoinRequestStatus, getToken, logout } from '@/lib/auth';

export const Route = createFileRoute('/_auth/join-pending/')({
  component: JoinPendingPage,
});

function JoinPendingPage() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<
    'loading' | 'pending' | 'approved' | 'rejected' | 'error'
  >('loading');
  const [checking, setChecking] = useState(false);

  const refreshStatus = useCallback(async () => {
    setChecking(true);
    try {
      const nextStatus = await getJoinRequestStatus();
      if (nextStatus === 'none') {
        setStatus('error');
      } else if (nextStatus === 'approved') {
        setStatus('approved');
      } else {
        setStatus(nextStatus);
      }
    } catch {
      setStatus('error');
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    if (!getToken()) {
      void navigate({ to: '/login' });
      return;
    }
    void refreshStatus();
  }, [navigate, refreshStatus]);

  const keluar = async () => {
    try {
      await logout();
    } catch {
      // Logout clears the local session even if the API is unavailable.
    } finally {
      await navigate({ to: '/login' });
    }
  };

  return (
    <main className="relative flex min-h-dvh w-full items-center justify-center px-4 py-10">
      <Link
        className="absolute top-4 right-4 z-20 inline-flex items-center sm:right-6"
        to="/"
      >
        <Logo className="h-7" />
      </Link>
      <section className="flex w-full max-w-md flex-col items-center gap-4 rounded-lg border bg-card p-6 text-center shadow-sm">
        {status === 'loading' ? (
          <>
            <h1 className="font-title text-xl font-semibold text-foreground">
              Memeriksa permintaan…
            </h1>
            <p className="font-sans text-sm text-muted-foreground">
              Mohon tunggu sebentar.
            </p>
          </>
        ) : status === 'pending' ? (
          <>
            <h1 className="font-title text-xl font-semibold text-foreground">
              Menunggu persetujuan owner
            </h1>
            <p className="font-sans text-sm text-muted-foreground">
              Akun Anda sudah dibuat. Owner workspace perlu menyetujui
              permintaan sebelum Anda dapat menggunakan workspace.
            </p>
            <ButtonPrimary
              disabled={checking}
              onClick={() => void refreshStatus()}
              type="button"
            >
              {checking ? 'Memeriksa…' : 'Periksa status persetujuan'}
            </ButtonPrimary>
            <ButtonSecondary onClick={() => void keluar()} type="button">
              Keluar
            </ButtonSecondary>
          </>
        ) : status === 'approved' ? (
          <>
            <h1 className="font-title text-xl font-semibold text-foreground">
              Permintaan disetujui
            </h1>
            <p className="font-sans text-sm text-muted-foreground">
              Anda sudah dapat masuk ke workspace sebagai staf.
            </p>
            <ButtonPrimary
              onClick={() => void navigate({ to: '/workspace/tasks' })}
              type="button"
            >
              Buka workspace
            </ButtonPrimary>
          </>
        ) : status === 'rejected' ? (
          <>
            <h1 className="font-title text-xl font-semibold text-foreground">
              Permintaan tidak disetujui
            </h1>
            <p className="font-sans text-sm text-muted-foreground">
              Owner belum menyetujui permintaan bergabung Anda. Hubungi owner
              jika Anda merasa ini keliru.
            </p>
            <ButtonSecondary onClick={() => void keluar()} type="button">
              Keluar
            </ButtonSecondary>
          </>
        ) : (
          <>
            <h1 className="font-title text-xl font-semibold text-foreground">
              Status permintaan tidak tersedia
            </h1>
            <p className="font-sans text-sm text-muted-foreground">
              Masuk lagi menggunakan akun yang menerima undangan.
            </p>
            <ButtonSecondary
              onClick={() => void navigate({ to: '/login' })}
              type="button"
            >
              Kembali ke login
            </ButtonSecondary>
          </>
        )}
      </section>
    </main>
  );
}
