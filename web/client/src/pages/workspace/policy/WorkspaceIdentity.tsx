import { BadgeCheckIcon, BotIcon, LaptopIcon, PencilIcon, ShieldCheckIcon } from "lucide-react";
import { type FormEvent, useMemo, useState } from "react";
import GerobakFeatures from "@/assets/illustration/gerobak-features.png";
import PerisaiIllustration from "@/assets/illustration/perisai-illustration.png";
import { ButtonPrimary, ButtonSecondary } from "@/components/pixel-button";
import { Input } from "@/components/ui/input";
import { SelectBasic } from "@/components/ui/select-basic";
import { ApiError, getSession, saveSession, updateStoreProfile } from "@/lib/auth";

const jenisUsahaDasar = [
  { label: "Ritel / Toko", value: "ritel" },
  { label: "Jasa / Layanan", value: "jasa" },
];

const labelValidasi: Record<string, string> = {
  name: "Nama usaha",
  type: "Jenis usaha",
  address: "Alamat",
};

function labelJenisUsaha(value?: string): string {
  if (!value) return "Jenis usaha belum diisi";
  if (value === "ritel") return "Ritel / Toko";
  if (value === "jasa") return "Jasa / Layanan";
  return value;
}

function pesanGalatApi(error: ApiError): string {
  const detail = error.details?.[0];
  if (!detail) return error.message;
  const label = detail.field ? labelValidasi[detail.field] : undefined;
  if (detail.message === "is required") {
    return label ? `${label} wajib diisi.` : "Ada data wajib yang belum diisi.";
  }
  const batas = detail.message.match(/^must be (at least|at most) (\d+) characters$/);
  if (batas) {
    return `${label ?? "Data"} ${batas[1] === "at least" ? "minimal" : "maksimal"} ${batas[2]} karakter.`;
  }
  return label ? `${label}: ${detail.message}` : detail.message;
}

const info = [
  {
    label: "Perangkat:",
    value: "Desktop belum terhubung",
    icon: LaptopIcon,
    iconClass: "text-foreground",
  },
  {
    label: "Enkripsi:",
    value: "AES-256",
    icon: ShieldCheckIcon,
    iconClass: "text-emerald-700 dark:text-emerald-300",
  },
  {
    label: "Agen:",
    value: "Belum ada agen aktif",
    icon: BotIcon,
    iconClass: "text-amber-700 dark:text-amber-300",
  },
];

export default function WorkspaceIdentity() {
  const session = getSession();
  const [store, setStore] = useState(session?.store);
  const [editTerbuka, setEditTerbuka] = useState(false);
  const [namaUsaha, setNamaUsaha] = useState(session?.store.name ?? "");
  const [jenis, setJenis] = useState(session?.store.type || "ritel");
  const [jenisLain, setJenisLain] = useState(session?.store.type && session.store.type !== "ritel" && session.store.type !== "jasa" ? session.store.type : "");
  const [menuJenisTerbuka, setMenuJenisTerbuka] = useState(false);
  const [alamat, setAlamat] = useState(session?.store.address ?? "");
  const [galat, setGalat] = useState<string | null>(null);
  const [menyimpan, setMenyimpan] = useState(false);
  const ownerName = session?.user.name || "Pemilik Usaha";
  const storeSlug = store?.slug || session?.store.slug || "-";

  const opsiJenis = useMemo(() => {
    if (jenis && !jenisUsahaDasar.some((item) => item.value === jenis)) {
      return [...jenisUsahaDasar, { label: jenis, value: jenis }];
    }
    return jenisUsahaDasar;
  }, [jenis]);

  function bukaEdit() {
    setNamaUsaha(store?.name ?? "");
    const tipe = store?.type || "ritel";
    setJenis(tipe);
    setJenisLain(tipe === "ritel" || tipe === "jasa" ? "" : tipe);
    setAlamat(store?.address ?? "");
    setGalat(null);
    setEditTerbuka(true);
  }

  function tutupEdit() {
    setEditTerbuka(false);
    setGalat(null);
    setMenuJenisTerbuka(false);
  }

  function pilihJenis(nilai: string) {
    setJenis(nilai);
    setJenisLain(nilai === "ritel" || nilai === "jasa" ? "" : nilai);
  }

  function pakaiJenisLain() {
    const bersih = jenisLain.trim();
    if (!bersih || bersih.length > 100) return;
    setJenis(bersih);
    setJenisLain(bersih);
    setMenuJenisTerbuka(false);
  }

  async function simpanProfil(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setGalat(null);

    const name = namaUsaha.trim();
    const type = jenis.trim();
    const address = alamat.trim();

    if (!name) {
      setGalat("Nama usaha wajib diisi.");
      return;
    }
    if (name.length < 2) {
      setGalat("Nama usaha minimal 2 karakter.");
      return;
    }
    if (name.length > 255) {
      setGalat("Nama usaha maksimal 255 karakter.");
      return;
    }
    if (!type) {
      setGalat("Jenis usaha wajib dipilih atau ditulis.");
      return;
    }
    if (type.length > 100) {
      setGalat("Jenis usaha maksimal 100 karakter.");
      return;
    }
    if (address.length > 500) {
      setGalat("Alamat maksimal 500 karakter.");
      return;
    }

    setMenyimpan(true);
    try {
      const updated = await updateStoreProfile({ name, type, address });
      setStore(updated);
      const current = getSession();
      if (current) saveSession({ ...current, store: updated });
      setEditTerbuka(false);
    } catch (error) {
      if (error instanceof ApiError) {
        setGalat(pesanGalatApi(error));
        return;
      }
      setGalat("Tidak dapat menghubungi server.");
    } finally {
      setMenyimpan(false);
    }
  }

  return (
    <section className="overflow-hidden rounded-lg border bg-card shadow-sm">
      <div className="flex flex-col justify-between gap-5 p-5 md:flex-row md:items-center lg:p-6">
        <div className="flex min-w-0 items-start gap-4 sm:items-center">
          <div className="relative flex size-20 shrink-0 items-center justify-center rounded-md border bg-muted/40 p-1.5">
            <img alt="Ikon usaha" className="size-full object-contain [image-rendering:pixelated]" height={80} src={GerobakFeatures} width={80} />
            <span className="absolute -right-1.5 -bottom-1.5 flex size-6 items-center justify-center rounded-full border-2 border-card bg-blue-600 text-white shadow-sm">
              <BadgeCheckIcon className="size-3.5" />
            </span>
          </div>

          <div className="flex min-w-0 flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-sm border border-blue-200 bg-blue-50 px-2 py-0.5 font-label text-xs text-blue-700 dark:border-blue-900 dark:bg-blue-950 dark:text-blue-300">
                <BadgeCheckIcon className="size-3" />
                Tanda Usaha Resmi
              </span>
              <span className="font-label text-xs tabular-nums text-muted-foreground">ID #{storeSlug}</span>
            </div>
            <h2 className="wrap-break-word font-title text-lg font-semibold text-foreground">{store?.name || "Nama usaha belum diisi"}</h2>
            <span className="font-sans text-sm text-muted-foreground">
              Pemilik Sah: <strong className="font-medium text-foreground">{ownerName}</strong> • {labelJenisUsaha(store?.type)}
            </span>
            {store?.address ? <span className="font-sans text-sm text-muted-foreground">Alamat: {store.address}</span> : null}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 md:flex-col md:items-end">
          <ButtonPrimary className="gap-1.5" disabled={editTerbuka} onClick={bukaEdit} type="button">
            <PencilIcon className="size-3.5" />
            Edit
          </ButtonPrimary>
          <div className="hidden items-center gap-2.5 rounded-md border bg-muted/40 px-3 py-1.5 sm:flex">
            <img alt="Ikon perisai dan gembok keamanan BISA" className="size-7 shrink-0 object-contain [image-rendering:pixelated]" height={28} src={PerisaiIllustration} width={28} />
            <div className="flex flex-col">
              <span className="font-label text-xs text-foreground">Otoritas Penuh</span>
              <span className="font-label text-xs text-muted-foreground">PIN Owner Aktif</span>
            </div>
          </div>
        </div>
      </div>

      {editTerbuka ? (
        <form className="flex flex-col gap-4 border-t bg-muted/30 px-5 py-5 lg:px-6" noValidate onSubmit={simpanProfil}>
          <div className="flex flex-col gap-1">
            <h3 className="font-title text-base font-semibold text-foreground">Ubah Data Usaha</h3>
            <p className="font-sans text-sm text-muted-foreground">Perbarui nama, jenis, atau alamat usaha. Perubahan langsung dipakai di seluruh tampilan.</p>
          </div>

          {galat ? (
            <p className="rounded-sm border border-red-300 bg-red-50 px-3 py-2 font-sans text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300" role="alert">
              {galat}
            </p>
          ) : null}

          {/* biome-ignore lint/a11y/noLabelWithoutControl: label membungkus komponen Input shadcn */}
          <label className="flex max-w-md flex-col gap-1.5">
            <span className="font-label text-xs text-foreground">
              Nama Usaha{" "}
              <span aria-hidden="true" className="text-red-600">
                *
              </span>
            </span>
            <Input className="h-10 rounded-sm bg-card" maxLength={255} onChange={(event) => setNamaUsaha(event.target.value)} placeholder="Contoh: Warung Bakso Berkah" required value={namaUsaha} />
          </label>

          <div className="flex max-w-md flex-col gap-1.5">
            <span className="font-label text-xs text-foreground">
              Jenis Usaha{" "}
              <span aria-hidden="true" className="text-red-600">
                *
              </span>
            </span>
            <SelectBasic
              className="h-8 w-full rounded-sm bg-card"
              customInput={{
                value: jenisLain,
                placeholder: "Tulis jenis usaha lain…",
                onChange: setJenisLain,
                onCommit: pakaiJenisLain,
              }}
              items={opsiJenis}
              onOpenChange={setMenuJenisTerbuka}
              onValueChange={pilihJenis}
              open={menuJenisTerbuka}
              value={jenis}
            />
          </div>

          {/* biome-ignore lint/a11y/noLabelWithoutControl: label membungkus komponen Input shadcn */}
          <label className="flex max-w-md flex-col gap-1.5">
            <span className="font-label text-xs text-foreground">Alamat (Opsional)</span>
            <Input className="h-10 rounded-sm bg-card" maxLength={500} onChange={(event) => setAlamat(event.target.value)} placeholder="Alamat usaha (boleh dikosongkan)" value={alamat} />
          </label>

          <div className="flex flex-wrap gap-2">
            <ButtonPrimary disabled={menyimpan} type="submit">
              {menyimpan ? "Menyimpan…" : "Simpan Perubahan"}
            </ButtonPrimary>
            <ButtonSecondary disabled={menyimpan} onClick={tutupEdit} type="button">
              Batal
            </ButtonSecondary>
          </div>
        </form>
      ) : null}

      <div className="flex flex-col border-t bg-muted/40">
        <div className="grid grid-cols-1 gap-3 px-5 py-3 sm:grid-cols-3 lg:px-6">
          {info.map((item) => (
            <div className="flex min-w-0 items-center gap-2" key={item.label}>
              <item.icon className={`size-4 shrink-0 ${item.iconClass}`} />
              <span className="font-label text-xs text-muted-foreground">{item.label}</span>
              <span className="truncate font-label text-xs text-muted-foreground" title={item.value}>
                {item.value}
              </span>
            </div>
          ))}
        </div>
        <p className="border-t px-5 py-2 font-sans text-xs text-muted-foreground lg:px-6">Status perangkat dan agen muncul setelah aplikasi desktop terhubung.</p>
      </div>
    </section>
  );
}
