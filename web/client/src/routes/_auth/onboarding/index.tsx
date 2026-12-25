import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { type FormEvent, useEffect, useState } from "react";
import { Logo } from "@/components/icon";
import { Link } from "@/components/link";
import { ButtonPrimary } from "@/components/pixel-button";
import { Input } from "@/components/ui/input";
import { ApiError, getSession, getToken, me, saveSession, updateStoreProfile } from "@/lib/auth";

export const Route = createFileRoute("/_auth/onboarding/")({
  component: RouteComponent,
});

function RouteComponent() {
  const navigate = useNavigate();
  const session = getSession();
  const [namaUsaha, setNamaUsaha] = useState(session?.store?.name ?? "");
  const [jenis, setJenis] = useState(session?.store?.type ?? "ritel");
  const [alamat, setAlamat] = useState(session?.store?.address ?? "");
  const [galat, setGalat] = useState<string | null>(null);
  const [memproses, setMemproses] = useState(false);

  useEffect(() => {
    if (!getToken()) {
      void navigate({ to: "/login" });
    }
  }, [navigate]);

  async function simpan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setGalat(null);
    setMemproses(true);
    try {
      await updateStoreProfile({ name: namaUsaha.trim(), type: jenis, address: alamat.trim() });
      const fresh = await me();
      const cached = getSession();
      if (cached) {
        saveSession({ ...cached, user: fresh.user, store: fresh.store, role: fresh.role });
      }
      await navigate({ to: "/workspace" });
    } catch (error) {
      setMemproses(false);
      if (error instanceof ApiError) {
        setGalat(error.details?.[0]?.message ?? error.message);
        return;
      }
      setGalat("Tidak dapat menghubungi server.");
    }
  }

  return (
    <main className="relative flex min-h-screen w-full items-center justify-center px-4 py-10">
      <Link className="absolute top-4 right-4 z-20 sm:top-6 sm:right-6" to="/">
        <Logo className="h-7" />
      </Link>
      <form className="flex w-full max-w-md flex-col gap-4 rounded-lg border bg-card p-6 shadow-sm" onSubmit={simpan}>
        <div className="flex flex-col gap-1">
          <h1 className="font-title text-xl font-semibold text-foreground">Lengkapi Profil Usaha</h1>
          <p className="font-sans text-sm text-muted-foreground">Isi data usaha Anda untuk mulai menggunakan BISA.</p>
        </div>

        {galat ? (
          <p className="rounded-sm border border-red-300 bg-red-50 px-3 py-2 font-sans text-sm text-red-700" role="alert">
            {galat}
          </p>
        ) : null}

        <label className="flex flex-col gap-1.5">
          <span className="font-label text-xs text-foreground">Nama Usaha</span>
          <Input className="h-11" onChange={(event) => setNamaUsaha(event.target.value)} required value={namaUsaha} />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="font-label text-xs text-foreground">Jenis Usaha</span>
          <select className="h-11 rounded-sm border bg-card px-3 font-sans text-sm" onChange={(event) => setJenis(event.target.value)} value={jenis}>
            <option value="ritel">Ritel</option>
            <option value="jasa">Jasa</option>
          </select>
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="font-label text-xs text-foreground">Alamat</span>
          <Input className="h-11" onChange={(event) => setAlamat(event.target.value)} placeholder="Alamat usaha" required value={alamat} />
        </label>

        <ButtonPrimary className="w-full" disabled={memproses} type="submit">
          {memproses ? "Menyimpan…" : "Simpan & Lanjut"}
        </ButtonPrimary>
      </form>
    </main>
  );
}
