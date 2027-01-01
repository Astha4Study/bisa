import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/icon";
import { Link } from "@/components/link";
import { ButtonSecondary } from "@/components/pixel-button";
import { ApiError, completeGoogleLogin, desktopAuthUrl, landingPathFor } from "@/lib/auth";

export const Route = createFileRoute("/_auth/google-callback/")({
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
    const token = params.get("token");
    const desktop = params.get("desktop") === "1";
    if (!token) {
      setGalat("Token login Google tidak ditemukan.");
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
        setGalat("Gagal menyelesaikan login Google.");
      });
  }, [navigate]);

  return (
    <main className="relative flex min-h-dvh w-full items-center justify-center px-4 py-10">
      <Link className="absolute top-4 right-4 z-20 inline-flex items-center sm:right-6" to="/">
        <Logo className="h-7" />
      </Link>
      <div className="flex w-full max-w-md flex-col gap-3 rounded-lg border bg-card p-6 text-center shadow-sm">
        {sesiTerkirim ? (
          <>
            <h1 className="font-title text-lg font-semibold text-foreground">Berhasil login</h1>
            <p className="font-sans text-sm text-muted-foreground">
              Sesi sudah dikirim ke BISA Desktop. Anda boleh menutup tab ini.
            </p>
            <p className="font-sans text-xs text-muted-foreground">
              Jika browser menampilkan dialog &quot;Open BISA Desktop?&quot;, centang
              &quot;Always allow...&quot; lalu klik &quot;Open BISA Desktop&quot;.
            </p>
            <ButtonSecondary
              className="mt-1 self-center"
              onClick={() => {
                const token = new URLSearchParams(window.location.search).get("token");
                if (token) window.location.href = desktopAuthUrl(token);
              }}
              type="button"
            >
              Kirim ulang ke desktop
            </ButtonSecondary>
          </>
        ) : galat ? (
          <>
            <h1 className="font-title text-lg font-semibold text-foreground">Login Google gagal</h1>
            <p className="font-sans text-sm text-muted-foreground">{galat}</p>
            <Link className="font-sans text-sm text-blue-600 underline" to="/login">
              Kembali ke halaman masuk
            </Link>
          </>
        ) : (
          <>
            <h1 className="font-title text-lg font-semibold text-foreground">Menyelesaikan login Google…</h1>
            <p className="font-sans text-sm text-muted-foreground">Mohon tunggu sebentar.</p>
          </>
        )}
      </div>
    </main>
  );
}
