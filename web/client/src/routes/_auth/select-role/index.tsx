import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRightIcon, CircleCheckIcon, CircleIcon } from "lucide-react";
import { type FormEvent, useState } from "react";
import KasirDiam from "@/assets/illustration/kasir-diam.png";
import PemilikUmkmDiam from "@/assets/illustration/pemilik-UMKM-diam.png";
import PenjualDiam from "@/assets/illustration/penjual-diam.png";
import SelectRoleIllustration from "@/assets/illustration/select-role-illustration.png";
import { Logo } from "@/components/icon";
import { Link } from "@/components/link";
import { ButtonPrimary } from "@/components/pixel-button";
import { Input } from "@/components/ui/input";
import { SelectBasic } from "@/components/ui/select-basic";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_auth/select-role/")({
  component: RouteComponent,
});

type IdPeran = "admin" | "owner" | "staff";

type OpsiPeran = {
  id: IdPeran;
  nama: string;
  lencana: string;
  lencanaClass: string;
  deskripsi: string;
  catatan: string;
  gambar: string;
  alt: string;
};

const daftarPeran: OpsiPeran[] = [
  {
    id: "admin",
    nama: "Admin",
    lencana: "UMKM Mandiri",
    lencanaClass: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
    deskripsi: "Untuk usaha mandiri tanpa tim terpisah. Kelola kasir, stok, dan agen AI langsung sendiri.",
    catatan: "Akses penuh mandiri",
    gambar: PenjualDiam,
    alt: "Karakter Admin UMKM Mandiri",
  },
  {
    id: "owner",
    nama: "Owner",
    lencana: "Punya Tim / Staf",
    lencanaClass: "bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
    deskripsi: "Pemilik usaha yang membawahi staf. Atur hak akses RBAC dan Approval Gate PIN.",
    catatan: "Kontrol & kode undangan",
    gambar: PemilikUmkmDiam,
    alt: "Karakter Owner Pemilik Usaha",
  },
  {
    id: "staff",
    nama: "Staff",
    lencana: "Sambung ke Owner",
    lencanaClass: "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
    deskripsi: "Kasir atau admin gudang yang wajib terhubung ke workspace milik Owner.",
    catatan: "Butuh kode Owner",
    gambar: KasirDiam,
    alt: "Karakter Staff Kasir & Gudang",
  },
];

const posisiTugas = [
  { value: "kasir", label: "Kasir Shift" },
  { value: "gudang", label: "Admin Gudang" },
];

function RouteComponent() {
  const navigate = useNavigate();
  const [peranAktif, setPeranAktif] = useState<IdPeran>("owner");
  const [namaUsaha, setNamaUsaha] = useState("");
  const [pinOwner, setPinOwner] = useState("");
  const [kodeOwner, setKodeOwner] = useState("");
  const [posisi, setPosisi] = useState("kasir");

  const peranTerpilih = daftarPeran.find((peran) => peran.id === peranAktif) ?? daftarPeran[1]!;

  const lanjutkan = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    navigate({ to: "/workspace" });
  };

  return (
    <main className="relative isolate flex min-h-dvh w-full flex-col items-center justify-center px-4 py-16 sm:px-6">
      {/* background: selalu memenuhi tinggi halaman, menempel di bawah */}
      <img alt="" aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 size-full select-none object-cover object-bottom [image-rendering:pixelated]" src={SelectRoleIllustration} />

      <Link className="absolute top-4 right-4 z-20 inline-flex items-center sm:right-6" to="/">
        <Logo className="h-7" />
      </Link>

      <div className="flex w-full max-w-4xl flex-col gap-4 rounded-lg border bg-card/95 p-5 shadow-sm backdrop-blur-sm sm:p-6">
        <div className="mx-auto flex max-w-xl flex-col gap-1 text-center">
          <h1 className="text-balance font-title text-2xl font-semibold tracking-tight text-foreground">Pilih Peran Anda di BISA</h1>
          <p className="text-pretty font-sans text-sm text-muted-foreground">Sesuaikan struktur workspace dengan cara usaha Anda dijalankan.</p>
        </div>

        <fieldset className="grid grid-cols-1 items-stretch gap-3 md:grid-cols-3">
          <legend className="sr-only">Pilihan peran workspace</legend>

          {daftarPeran.map((peran) => {
            const terpilih = peranAktif === peran.id;

            return (
              <button
                key={peran.id}
                aria-pressed={terpilih}
                className={cn("flex h-full flex-col justify-between gap-3 rounded-md border-2 p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600", terpilih ? "border-blue-600 bg-blue-50/60 dark:border-blue-400 dark:bg-blue-950/40" : "border-border bg-card hover:bg-muted/50")}
                onClick={() => setPeranAktif(peran.id)}
                type="button"
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <img alt={peran.alt} className="size-12 shrink-0 rounded-md bg-muted/50 object-contain [image-rendering:pixelated]" height={48} src={peran.gambar} width={48} />
                    <span className={cn("rounded-sm px-2.5 py-0.5 font-label text-xs", peran.lencanaClass)}>{peran.lencana}</span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <h2 className="font-title text-lg font-semibold text-foreground">{peran.nama}</h2>
                    <p className="text-pretty font-sans text-sm text-muted-foreground">{peran.deskripsi}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t pt-3">
                  <span className={cn("font-label text-xs", terpilih ? "text-blue-600 dark:text-blue-400" : "text-muted-foreground")}>{peran.catatan}</span>
                  {terpilih ? <CircleCheckIcon className="size-4 shrink-0 text-blue-600 dark:text-blue-400" /> : <CircleIcon className="size-4 shrink-0 text-muted-foreground" />}
                </div>
              </button>
            );
          })}
        </fieldset>

        <form className="flex flex-col justify-between gap-4 rounded-md border bg-muted/40 p-4 lg:flex-row lg:items-end" onSubmit={lanjutkan}>
          {peranAktif === "staff" ? (
            <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
              {/* biome-ignore lint/a11y/noLabelWithoutControl: label membungkus komponen Input shadcn */}
              <label className="flex flex-col gap-1">
                <span className="font-label text-xs text-foreground">Kode Workspace Owner</span>
                <Input className="h-10 rounded-sm bg-card px-3 font-label text-sm tabular-nums" onChange={(event) => setKodeOwner(event.target.value)} placeholder="Contoh: #UMKM-042" required type="text" value={kodeOwner} />
              </label>

              <div className="flex flex-col gap-1">
                <span className="font-label text-xs text-foreground">Posisi Tugas</span>
                <SelectBasic
                  className="h-10 w-full rounded-sm bg-card px-3 data-[size=default]:h-10"
                  items={posisiTugas}
                  onValueChange={setPosisi}
                  value={posisi}
                />
              </div>
            </div>
          ) : (
            <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
              {/* biome-ignore lint/a11y/noLabelWithoutControl: label membungkus komponen Input shadcn */}
              <label className="flex flex-col gap-1">
                <span className="font-label text-xs text-foreground">Nama Usaha</span>
                <Input className="h-10 rounded-sm bg-card px-3 font-sans text-sm" onChange={(event) => setNamaUsaha(event.target.value)} placeholder="Contoh: Warung Bakso Berkah" required type="text" value={namaUsaha} />
              </label>

              {/* biome-ignore lint/a11y/noLabelWithoutControl: label membungkus komponen Input shadcn */}
              <label className="flex flex-col gap-1">
                <span className="font-label text-xs text-foreground">PIN Approval Owner (4 Digit)</span>
                <Input className="h-10 rounded-sm bg-card px-3 font-label text-sm tabular-nums" inputMode="numeric" maxLength={4} onChange={(event) => setPinOwner(event.target.value)} placeholder="4 digit" required type="password" value={pinOwner} />
              </label>
            </div>
          )}

          <ButtonPrimary className="w-full shrink-0 gap-2 py-2.5 lg:w-auto" type="submit">
            <span>Masuk sebagai {peranTerpilih.nama}</span>
            <ArrowRightIcon className="size-4" />
          </ButtonPrimary>
        </form>
      </div>
    </main>
  );
}
