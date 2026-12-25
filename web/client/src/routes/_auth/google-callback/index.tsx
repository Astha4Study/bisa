import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Logo } from "@/components/icon";
import { Link } from "@/components/link";
import { ApiError, completeGoogleLogin, desktopAuthUrl, landingPathFor } from "@/lib/auth";

export const Route = createFileRoute("/_auth/google-callback/")({
  component: RouteComponent,
});

function RouteComponent() {
  const navigate = useNavigate();
  const [galat, setGalat] = useState<string | null>(null);
  const [sesiTerkirim, setSesiTerkirim] = useState(false);

  useEffect(() => {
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
