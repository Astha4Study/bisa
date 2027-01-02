import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { DesktopAuthResult } from '@/components/desktop-auth-result';
import { Logo } from '@/components/icon';
import { Link } from '@/components/link';
import {
  ApiError,
  completeGoogleLogin,
  desktopAuthUrl,
  getSession,
  landingPathFor,
} from '@/lib/auth';

export const Route = createFileRoute('/_auth/google-callback/')({
  component: RouteComponent,
});

function RouteComponent() {
  const navigate = useNavigate();
  const [galat, setGalat] = useState<string | null>(null);
  const [sesiTerkirim, setSesiTerkirim] = useState(false);
  // Cegah pemrosesan token dobel saat efek dijalankan dua kali.
  const sudahProses = useRef(false);

  useEffect(() => {
    if (sudahProses.current) return;
    sudahProses.current = true;
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token');
    const desktop = params.get('desktop') === '1';
    if (!token) {
      setGalat('Token login Google tidak ditemukan.');
      return;
    }
    completeGoogleLogin(token)
      .then((session) => {
        if (desktop) {
          setSesiTerkirim(true);
          window.location.href = desktopAuthUrl(token);
          return;
        }
        navigate({ to: landingPathFor(session) });
      })
      .catch((error) => {
        if (error instanceof ApiError) {
          setGalat(error.message);
          return;
        }
        setGalat('Gagal menyelesaikan login Google.');
      });
  }, [navigate]);

  const token = new URLSearchParams(window.location.search).get('token');
  const kirimUlangKeDesktop = () => {
    if (token) {
      window.location.href = desktopAuthUrl(token);
      return;
    }
    navigate({ to: '/login' });
  };

  if (sesiTerkirim) {
    const sesi = getSession();
    return (
      <DesktopAuthResult
        actionLabel="Kirim ulang ke desktop"
        footerLinkLabel="Ke Dashboard"
        footerLinkTo={sesi ? landingPathFor(sesi) : '/workspace'}
        footerMeta={`Workspace: ${sesi?.store?.name ?? 'BISA'}`}
        message="Sesi sudah dikirim ke BISA Desktop. Anda boleh menutup tab ini."
        onAction={kirimUlangKeDesktop}
        status="success"
        tip={
          <>
            Jika browser menampilkan dialog{' '}
            <strong className="font-medium text-foreground">
              “Open BISA Desktop?”
            </strong>
            , centang{' '}
            <strong className="font-medium text-foreground">
              “Always allow...”
            </strong>{' '}
            lalu klik{' '}
            <strong className="font-medium text-foreground">
              “Open BISA Desktop”
            </strong>
            .
          </>
        }
        title="Berhasil login"
      />
    );
  }

  if (galat) {
    return (
      <DesktopAuthResult
        actionLabel="Coba lagi ke desktop"
        footerLinkLabel="Kembali ke Masuk"
        footerLinkTo="/login"
        footerMeta="BISA Desktop • Login Google"
        message="Sesi tidak dapat dikirim ke BISA Desktop karena tautan kedaluwarsa atau koneksi terputus."
        note={galat}
        onAction={kirimUlangKeDesktop}
        status="failed"
        tip={
          <>
            Pastikan aplikasi{' '}
            <strong className="font-medium text-foreground">
              BISA Desktop
            </strong>{' '}
            sudah terpasang dan berjalan di perangkat Anda, lalu coba kirim
            ulang sesi.
          </>
        }
        title="Gagal login ke desktop"
      />
    );
  }

  return (
    <main className="relative flex min-h-dvh w-full items-center justify-center px-4 py-10">
      <Link
        className="absolute top-4 right-4 z-20 inline-flex items-center sm:right-6"
        to="/"
      >
        <Logo className="h-7" />
      </Link>
      <div className="flex w-full max-w-md flex-col gap-3 rounded-lg border bg-card p-6 text-center shadow-sm">
        <h1 className="font-title text-lg font-semibold text-foreground">
          Menyelesaikan login Google…
        </h1>
        <p className="font-sans text-sm text-muted-foreground">
          Mohon tunggu sebentar.
        </p>
      </div>
    </main>
  );
}
