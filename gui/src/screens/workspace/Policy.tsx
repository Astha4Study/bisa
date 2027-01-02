import {
  BadgeCheckIcon,
  BotIcon,
  KeyRoundIcon,
  LaptopIcon,
  LockIcon,
  MegaphoneIcon,
  MonitorIcon,
  PencilIcon,
  PercentIcon,
  ReceiptTextIcon,
  ShieldCheckIcon,
  UserRoundIcon,
  WalletIcon,
} from "lucide-react";
import { Fragment, type FormEvent, useCallback, useEffect, useState } from "react";
import GerobakFeatures from "@/assets/illustration/gerobak-features.png";
import HakAksesIllustration from "@/assets/illustration/hak-akses-illustration.png";
import PerisaiIllustration from "@/assets/illustration/perisai-illustration.png";
import { ApprovalPinDialog } from "@/components/approval-pin-dialog";
import { ButtonDanger, ButtonPrimary, ButtonSecondary } from "@/components/pixel-button";
import { Badge, Card, CardHeader } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { type ApiSession, clearSession, createInvitationRequest, deleteUserRequest, type InvitationItem, type JoinRequest, listDevicesRequest, listInvitationsRequest, listJoinRequestsRequest, listMembersRequest, listUsersRequest, reviewJoinRequestRequest, revokeDeviceRequest, updateStoreProfileRequest, updateUserRequest, type UserItem, type WorkspaceMember } from "@/lib/api";
import { useNamaPerangkat } from "@/lib/perangkat";
import { validateApprovalPin } from "@/lib/gate";
import { permissionsFor, roleLabel, type PeranAktif } from "@/lib/rbac";

interface PolicyProps {
  role: PeranAktif;
  session?: ApiSession | null;
  onLogout?: () => void;
  onStoreUpdated?: (store: ApiSession["store"]) => void;
}

const labelIzin: Record<string, string> = {
  transaksi: "Mencatat transaksi",
  stok: "Mengelola stok barang",
  tagihan: "Mengelola tagihan",
};

type OpsiAturan = { value: string; label: string };

const opsiDiskon: OpsiAturan[] = [
  { value: "10", label: "10% / struk" },
  { value: "20", label: "20% / struk" },
  { value: "30", label: "30% / struk" },
  { value: "50", label: "50% / struk" },
];
const opsiPo: OpsiAturan[] = [
  { value: "250000", label: "Rp 250.000" },
  { value: "500000", label: "Rp 500.000" },
  { value: "1000000", label: "Rp 1.000.000" },
];
const opsiWa: OpsiAturan[] = [
  { value: "5", label: "5 kontak" },
  { value: "10", label: "10 kontak" },
  { value: "25", label: "25 kontak" },
];
const opsiAlertBiaya: OpsiAturan[] = [
  { value: "15000", label: "Rp 15.000/hr" },
  { value: "25000", label: "Rp 25.000/hr" },
  { value: "50000", label: "Rp 50.000/hr" },
];

function labelJenisUsaha(value?: string): string {
  if (!value) return "Jenis usaha belum diisi";
  if (value === "ritel") return "Ritel / Toko";
  if (value === "jasa") return "Jasa / Layanan";
  return value;
}

function PilihanAturan({
  disabled,
  id,
  opsi,
  onChange,
  value,
  className,
}: {
  disabled: boolean;
  id: string;
  opsi: OpsiAturan[];
  onChange: (value: string) => void;
  value: string;
  className: string;
}) {
  const terpilih = opsi.find((item) => item.value === value) ?? opsi[0];
  return (
    <Select
      disabled={disabled}
      items={opsi}
      onValueChange={(next) => {
        if (next) onChange(next.value);
      }}
      value={terpilih}
    >
      <SelectTrigger className={`min-w-0 rounded-sm ${className}`} id={id} size="sm">
        <SelectValue>
          {(item: OpsiAturan) => (
            <span className="font-sans text-xs tabular-nums">{item.label}</span>
          )}
        </SelectValue>
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} className="w-auto min-w-36 rounded-sm">
        <SelectGroup>
          {opsi.map((item) => (
            <SelectItem className="rounded-sm" key={item.value} value={item}>
              <span className="font-sans text-xs tabular-nums">{item.label}</span>
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

const akses = [
  {
    peran: "Owner (Pak Budi)",
    bacaPos: "Penuh",
    approve: "Butuh PIN Owner",
    ubahPolicy: "Diizinkan",
    terkunci: true,
  },
  {
    peran: "Kasir Shift",
    bacaPos: "Terbatas Shift",
    approve: "Ditolak",
    ubahPolicy: "Ditolak",
    terkunci: false,
  },
  {
    peran: "Admin Gudang",
    bacaPos: "Stok Saja",
    approve: "Ditolak",
    ubahPolicy: "Ditolak",
    terkunci: false,
  },
];

export function Policy({ role, session = null, onLogout, onStoreUpdated }: PolicyProps) {
  const namaPerangkat = useNamaPerangkat();
  const izin = permissionsFor(role);
  const editable = izin.canEditPolicy;
  const [anggota, setAnggota] = useState<UserItem[]>([]);
  const [rekanTim, setRekanTim] = useState<WorkspaceMember[]>([]);
  const [joinRequests, setJoinRequests] = useState<JoinRequest[]>([]);
  const [undangan, setUndangan] = useState<InvitationItem[]>([]);
  const [galat, setGalat] = useState<string | null>(null);
  const [toko, setToko] = useState<ApiSession["store"] | null>(session?.store ?? null);

  useEffect(() => {
    setToko(session?.store ?? null);
  }, [session]);

  const muatHakAkses = useCallback(async () => {
    if (!session) {
      setAnggota([]);
      setRekanTim([]);
      setJoinRequests([]);
      setUndangan([]);
      setGalat(null);
      return;
    }
    try {
      if (izin.canManageUsers) {
        const [users, requests, invites] = await Promise.all([
          listUsersRequest(),
          listJoinRequestsRequest(),
          listInvitationsRequest(),
        ]);
        setAnggota(users);
        setJoinRequests(requests ?? []);
        setUndangan(invites ?? []);
      } else {
        // Staf tidak boleh memakai endpoint kelola anggota; cukup ringkasan
        // nama & peran agar tahu siapa pemilik dan rekan stafnya.
        setAnggota([]);
        setJoinRequests([]);
        setUndangan([]);
        setRekanTim(await listMembersRequest());
      }
      setGalat(null);
    } catch {
      setGalat("Gagal memuat data hak akses dari server.");
    }
  }, [izin.canManageUsers, session]);

  useEffect(() => {
    void muatHakAkses();

    if (!session) return;
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") void muatHakAkses();
    }, 15000);
    const segarkanSaatAktif = () => {
      if (document.visibilityState === "visible") void muatHakAkses();
    };
    window.addEventListener("focus", segarkanSaatAktif);
    document.addEventListener("visibilitychange", segarkanSaatAktif);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", segarkanSaatAktif);
      document.removeEventListener("visibilitychange", segarkanSaatAktif);
    };
  }, [izin.canManageUsers, muatHakAkses, session]);

  const ownerDariServer = anggota.find((u) => u.role === "owner");
  const ownerRingkas = rekanTim.find((u) => u.role === "owner");
  const owner = ownerDariServer
    ? { id: ownerDariServer.id, name: ownerDariServer.name, email: ownerDariServer.email, is_active: ownerDariServer.is_active }
    : ownerRingkas
      ? {
          id: ownerRingkas.id,
          name: ownerRingkas.name,
          email: `Pemilik usaha ${toko?.name ?? session?.store?.name ?? ""}`.trim(),
          is_active: ownerRingkas.is_active,
        }
      : session
        ? {
            id: session.user.id,
            name: izin.canManageUsers ? session.user.name : "Pemilik Usaha",
            email: izin.canManageUsers ? session.user.email : (session.store?.name ?? "Pemilik workspace ini"),
            is_active: true,
          }
        : null;
  const staf = anggota.filter((u) => u.role !== "owner" && u.role !== "pending");
  const stafRingkas = rekanTim.filter((u) => u.role !== "owner");
  const stafLainRingkas = stafRingkas.filter((u) => !u.is_self);
  const emailTerdaftar = new Set(anggota.map((u) => u.email.toLowerCase()));
  const undanganMenunggu = undangan.filter((u) => !emailTerdaftar.has(u.email.toLowerCase()) && new Date(u.expires_at).getTime() > Date.now());
  const namaUsaha = toko?.name ?? session?.store?.name ?? "Warung Bakso Berkah";
  const storeSlug = toko?.slug ?? session?.store?.slug ?? "-";
  const jenisUsaha = labelJenisUsaha(toko?.type ?? session?.store?.type);
  const alamatToko = toko?.address ?? session?.store?.address ?? "";
  const ownerName = owner?.name ?? session?.user.name ?? "Pemilik Usaha";

  const [diskon, setDiskon] = useState("20");
  const [po, setPo] = useState("500000");
  const [wa, setWa] = useState("10");
  const [readOnly, setReadOnly] = useState(true);
  const [alertBiaya, setAlertBiaya] = useState("25000");

  const [emailStaf, setEmailStaf] = useState("");
  const [izinStaf, setIzinStaf] = useState<Record<string, boolean>>({
    stok: true,
    transaksi: true,
    tagihan: true,
  });
  const [mengirimUndangan, setMengirimUndangan] = useState(false);
  const [galatUndangan, setGalatUndangan] = useState<string | null>(null);
  const [suksesUndangan, setSuksesUndangan] = useState<string | null>(null);
  const [linkTerakhir, setLinkTerakhir] = useState<string | null>(null);
  const [memprosesJoin, setMemprosesJoin] = useState<string | null>(null);
  const [galatJoin, setGalatJoin] = useState<string | null>(null);
  const [formStafTerbuka, setFormStafTerbuka] = useState(false);
  const bisaUndang = editable && Boolean(session);
  const kolomAnggota = bisaUndang ? 6 : 5;

  const [editIdentitas, setEditIdentitas] = useState(false);
  const [namaUsahaInput, setNamaUsahaInput] = useState("");
  const [jenisUsahaInput, setJenisUsahaInput] = useState("");
  const [alamatUsaha, setAlamatUsaha] = useState("");
  const [galatIdentitas, setGalatIdentitas] = useState<string | null>(null);
  const [menyimpanIdentitas, setMenyimpanIdentitas] = useState(false);

  const [mengeditStaff, setMengeditStaff] = useState<UserItem | null>(null);
  const [editNamaStaff, setEditNamaStaff] = useState("");
  const [editEmailStaff, setEditEmailStaff] = useState("");
  const [editSandiStaff, setEditSandiStaff] = useState("");
  const [menyimpanAnggota, setMenyimpanAnggota] = useState(false);
  const [menghapusAnggota, setMenghapusAnggota] = useState<string | null>(null);
  const [konfirmasiHapus, setKonfirmasiHapus] = useState<string | null>(null);
  const [galatAnggota, setGalatAnggota] = useState<string | null>(null);
  const [suksesAnggota, setSuksesAnggota] = useState<string | null>(null);
  // Penghapusan staf menunggu konfirmasi PIN 4 digit.
  const [pinAnggota, setPinAnggota] = useState<{
    aksi: "staff-delete";
    id: string;
    nama: string;
    terapkan: () => Promise<boolean>;
  } | null>(null);
  const [galatPinAnggota, setGalatPinAnggota] = useState<string | null>(null);

  const [memutusPerangkat, setMemutusPerangkat] = useState(false);
  const [galatPerangkat, setGalatPerangkat] = useState<string | null>(null);

  const tinjauJoinRequest = async (id: string, decision: "approve" | "reject") => {
    setGalatJoin(null);
    setMemprosesJoin(id);
    try {
      await reviewJoinRequestRequest(id, decision);
      setJoinRequests((prev) => prev.filter((item) => item.id !== id));
      void muatHakAkses();
    } catch (error) {
      setGalatJoin(error instanceof Error ? error.message : "Gagal memproses permintaan bergabung.");
    } finally {
      setMemprosesJoin(null);
    }
  };

  const kirimUndangan = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setGalatUndangan(null);
    setSuksesUndangan(null);
    setLinkTerakhir(null);
    const email = emailStaf.trim();
    if (!email) {
      setGalatUndangan("Email staf wajib diisi.");
      return;
    }
    const permissions = Object.entries(izinStaf)
      .filter(([, dipilih]) => dipilih)
      .map(([kunci]) => kunci);
    setMengirimUndangan(true);
    try {
      const undanganBaru = await createInvitationRequest(email, permissions);
      setUndangan((prev) => [undanganBaru, ...prev.filter((item) => item.id !== undanganBaru.id)]);
      setFormStafTerbuka(false);
      setEmailStaf("");
      if (undanganBaru.email_sent === false) {
        setLinkTerakhir(undanganBaru.link ?? null);
        setGalatUndangan(`Undangan tersimpan, tetapi email gagal dikirim: ${undanganBaru.email_error ?? "kesalahan tidak diketahui"}`);
      } else {
        setSuksesUndangan(`Undangan berhasil dikirim ke ${undanganBaru.email}.`);
      }
    } catch (error) {
      setGalatUndangan(error instanceof Error ? error.message : "Gagal membuat undangan staf.");
    } finally {
      setMengirimUndangan(false);
    }
  };

  function bukaEditIdentitas() {
    setNamaUsahaInput(toko?.name ?? session?.store?.name ?? "");
    setJenisUsahaInput(toko?.type ?? session?.store?.type ?? "");
    setAlamatUsaha(toko?.address ?? session?.store?.address ?? "");
    setGalatIdentitas(null);
    setFormStafTerbuka(false);
    setMengeditStaff(null);
    setEditIdentitas(true);
  }

  async function simpanIdentitas(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setGalatIdentitas(null);
    const name = namaUsahaInput.trim();
    const type = jenisUsahaInput.trim();
    const address = alamatUsaha.trim();
    if (!name) {
      setGalatIdentitas("Nama usaha wajib diisi.");
      return;
    }
    if (name.length < 2) {
      setGalatIdentitas("Nama usaha minimal 2 karakter.");
      return;
    }
    if (name.length > 255) {
      setGalatIdentitas("Nama usaha maksimal 255 karakter.");
      return;
    }
    if (!type) {
      setGalatIdentitas("Jenis usaha wajib diisi.");
      return;
    }
    if (type.length > 100) {
      setGalatIdentitas("Jenis usaha maksimal 100 karakter.");
      return;
    }
    if (address.length > 500) {
      setGalatIdentitas("Alamat maksimal 500 karakter.");
      return;
    }
    setMenyimpanIdentitas(true);
    try {
      const updated = await updateStoreProfileRequest({ name, type, address });
      setToko(updated);
      onStoreUpdated?.(updated);
      setEditIdentitas(false);
    } catch (error) {
      setGalatIdentitas(
        error instanceof Error ? error.message : "Gagal menyimpan identitas usaha.",
      );
    } finally {
      setMenyimpanIdentitas(false);
    }
  }

  function mulaiEditStaff(item: UserItem) {
    setGalatAnggota(null);
    setSuksesAnggota(null);
    setKonfirmasiHapus(null);
    setFormStafTerbuka(false);
    setEditIdentitas(false);
    setMengeditStaff(item);
    setEditNamaStaff(item.name);
    setEditEmailStaff(item.email);
    setEditSandiStaff("");
  }

  function batalEditStaff() {
    setMengeditStaff(null);
    setEditNamaStaff("");
    setEditEmailStaff("");
    setEditSandiStaff("");
    setGalatAnggota(null);
  }

  async function terapkanSimpanAnggota(): Promise<boolean> {
    if (!mengeditStaff) return false;
    setGalatAnggota(null);
    setSuksesAnggota(null);
    const name = editNamaStaff.trim();
    const email = editEmailStaff.trim();
    const password = editSandiStaff;
    if (!name) {
      setGalatAnggota("Nama staf wajib diisi.");
      return false;
    }
    if (name.length < 2) {
      setGalatAnggota("Nama staf minimal 2 karakter.");
      return false;
    }
    if (name.length > 100) {
      setGalatAnggota("Nama staf maksimal 100 karakter.");
      return false;
    }
    if (!email) {
      setGalatAnggota("Email staf wajib diisi.");
      return false;
    }
    if (password && (password.length < 8 || password.length > 72)) {
      setGalatAnggota("Kata sandi baru harus 8–72 karakter.");
      return false;
    }
    setMenyimpanAnggota(true);
    try {
      const updated = await updateUserRequest(mengeditStaff.id, {
        name,
        email,
        ...(password ? { password } : {}),
      });
      setAnggota((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      setMengeditStaff(null);
      setEditNamaStaff("");
      setEditEmailStaff("");
      setEditSandiStaff("");
      setSuksesAnggota(`Data ${updated.name} diperbarui.`);
      return true;
    } catch (error) {
      setGalatAnggota(
        error instanceof Error ? error.message : "Gagal memperbarui anggota staf.",
      );
      return false;
    } finally {
      setMenyimpanAnggota(false);
    }
  }

  async function terapkanHapusAnggota(id: string): Promise<boolean> {
    setGalatAnggota(null);
    setSuksesAnggota(null);
    setMenghapusAnggota(id);
    try {
      await deleteUserRequest(id);
      setAnggota((prev) => prev.filter((item) => item.id !== id));
      if (mengeditStaff?.id === id) {
        setMengeditStaff(null);
        setEditNamaStaff("");
        setEditEmailStaff("");
        setEditSandiStaff("");
      }
      setKonfirmasiHapus(null);
      setSuksesAnggota("Anggota staf dihapus.");
      return true;
    } catch (error) {
      setGalatAnggota(
        error instanceof Error ? error.message : "Gagal menghapus anggota staf.",
      );
      return false;
    } finally {
      setMenghapusAnggota(null);
    }
  }

  // Penghapusan staf hanya berjalan setelah PIN Owner 4 digit valid.
  async function konfirmasiPinAnggota(pin: string) {
    if (!pinAnggota) return;
    const hasil = validateApprovalPin(role, pin, pinAnggota.aksi);
    if (!hasil.ok) {
      setGalatPinAnggota(hasil.error);
      return;
    }
    setGalatPinAnggota(null);
    const diterapkan = await pinAnggota.terapkan();
    if (diterapkan) {
      setPinAnggota(null);
    }
  }


  function simpanAnggota(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void terapkanSimpanAnggota();
  }

  function mintaPinHapusAnggota(item: UserItem) {
    setGalatAnggota(null);
    setSuksesAnggota(null);
    setGalatPinAnggota(null);
    setPinAnggota({
      aksi: "staff-delete",
      id: item.id,
      nama: item.name,
      terapkan: () => terapkanHapusAnggota(item.id),
    });
  }

  async function putuskanDesktop() {
    if (!editable) return;
    setGalatPerangkat(null);
    if (!session) {
      setGalatPerangkat("Sesi belum terhubung ke server.");
      return;
    }
    setMemutusPerangkat(true);
    try {
      const devices = await listDevicesRequest();
      const perangkatAktif = devices.find((device) => device.current);
      if (!perangkatAktif) {
        throw new Error("Perangkat desktop aktif tidak ditemukan.");
      }
      await revokeDeviceRequest(perangkatAktif.id);
      if (onLogout) {
        onLogout();
      } else {
        clearSession();
      }
    } catch (error) {
      setGalatPerangkat(
        error instanceof Error ? error.message : "Gagal memutuskan desktop.",
      );
    } finally {
      setMemutusPerangkat(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <div className="flex flex-col justify-between gap-5 p-5 md:flex-row md:items-center lg:p-6">
          <div className="flex min-w-0 items-start gap-4 sm:items-center">
            <div className="relative flex size-20 shrink-0 items-center justify-center rounded-md border bg-muted/40 p-1.5">
              <img
                alt="Ikon usaha"
                className="size-full object-contain [image-rendering:pixelated]"
                height={80}
                src={GerobakFeatures}
                width={80}
              />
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
                <span className="font-label text-xs tabular-nums text-muted-foreground">
                  ID #{storeSlug}
                </span>
              </div>
              <h2 className="wrap-break-word font-title text-lg font-semibold text-foreground">
                {namaUsaha}
              </h2>
              <span className="font-sans text-sm text-muted-foreground">
                Pemilik Sah:{" "}
                <strong className="font-medium text-foreground">{ownerName}</strong> •{" "}
                {jenisUsaha}
              </span>
              {alamatToko ? (
                <span className="font-sans text-sm text-muted-foreground">
                  Alamat: {alamatToko}
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 md:flex-col md:items-end">
            {editable && session ? (
              <ButtonPrimary
                className="gap-1.5"
                disabled={editIdentitas || menyimpanIdentitas}
                onClick={bukaEditIdentitas}
                type="button"
              >
                <PencilIcon className="size-3.5" />
                Edit
              </ButtonPrimary>
            ) : null}
            <div className="hidden items-center gap-2.5 rounded-md border bg-muted/40 px-3 py-1.5 sm:flex">
              <img
                alt="Ikon perisai dan gembok keamanan BISA"
                className="size-7 shrink-0 object-contain [image-rendering:pixelated]"
                height={28}
                src={PerisaiIllustration}
                width={28}
              />
              <div className="flex flex-col">
                <span className="font-label text-xs text-foreground">
                  {editable ? "Otoritas Penuh" : "Akses Terbatas"}
                </span>
                <span className="font-label text-xs text-muted-foreground">
                  {editable ? "PIN Owner Aktif" : "Sesuai peran"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {editIdentitas ? (
          <form
            className="flex flex-col gap-4 border-t bg-muted/30 px-5 py-5 lg:px-6"
            noValidate
            onSubmit={simpanIdentitas}
          >
            <div className="flex flex-col gap-1">
              <h3 className="font-title text-base font-semibold text-foreground">
                Ubah Data Usaha
              </h3>
              <p className="font-sans text-sm text-muted-foreground">
                Perbarui nama, jenis, atau alamat usaha. Perubahan langsung dipakai di seluruh tampilan.
              </p>
            </div>
            {galatIdentitas ? (
              <p
                className="rounded-sm border border-red-300 bg-red-50 px-3 py-2 font-sans text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
                role="alert"
              >
                {galatIdentitas}
              </p>
            ) : null}
            <div className="grid max-w-2xl gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-xs text-foreground">
                  Nama Usaha{" "}
                  <span aria-hidden="true" className="text-red-600">
                    *
                  </span>
                </span>
                <Input
                  disabled={menyimpanIdentitas}
                  maxLength={255}
                  onChange={(event) => setNamaUsahaInput(event.target.value)}
                  placeholder="Contoh: Warung Bakso Berkah"
                  required
                  value={namaUsahaInput}
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-xs text-foreground">
                  Jenis Usaha{" "}
                  <span aria-hidden="true" className="text-red-600">
                    *
                  </span>
                </span>
                <Input
                  disabled={menyimpanIdentitas}
                  maxLength={100}
                  onChange={(event) => setJenisUsahaInput(event.target.value)}
                  placeholder="Contoh: ritel atau jasa"
                  required
                  value={jenisUsahaInput}
                />
              </label>
              <label className="flex flex-col gap-1.5 sm:col-span-2">
                <span className="font-label text-xs text-foreground">Alamat (Opsional)</span>
                <Input
                  disabled={menyimpanIdentitas}
                  maxLength={500}
                  onChange={(event) => setAlamatUsaha(event.target.value)}
                  placeholder="Alamat usaha (boleh dikosongkan)"
                  value={alamatUsaha}
                />
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <ButtonPrimary disabled={menyimpanIdentitas} type="submit">
                {menyimpanIdentitas ? "Menyimpan…" : "Simpan Perubahan"}
              </ButtonPrimary>
              <ButtonSecondary
                disabled={menyimpanIdentitas}
                onClick={() => {
                  setEditIdentitas(false);
                  setGalatIdentitas(null);
                }}
                type="button"
              >
                Batal
              </ButtonSecondary>
            </div>
          </form>
        ) : null}

        <div className="flex flex-col border-t bg-muted/40">
          <div className="grid grid-cols-1 gap-3 px-5 py-3 sm:grid-cols-3 lg:px-6">
            <div className="flex min-w-0 items-center gap-2">
              <LaptopIcon className="size-4 shrink-0 text-foreground" />
              <span className="font-label text-xs text-muted-foreground">Perangkat:</span>
              <span className="truncate font-label text-xs text-muted-foreground" title={namaPerangkat}>
                {namaPerangkat}
              </span>
            </div>
            <div className="flex min-w-0 items-center gap-2">
              <ShieldCheckIcon className="size-4 shrink-0 text-emerald-700 dark:text-emerald-300" />
              <span className="font-label text-xs text-muted-foreground">Enkripsi:</span>
              <span className="truncate font-label text-xs text-muted-foreground">AES-256</span>
            </div>
            <div className="flex min-w-0 items-center gap-2">
              <BotIcon className="size-4 shrink-0 text-amber-700 dark:text-amber-300" />
              <span className="font-label text-xs text-muted-foreground">Agen:</span>
              <span className="truncate font-label text-xs text-muted-foreground">
                Belum ada agen aktif
              </span>
            </div>
          </div>
          <p className="border-t px-5 py-2 font-sans text-xs text-muted-foreground lg:px-6">
            Status agen dan sinkronisasi mengikuti sesi desktop yang terhubung ke server.
          </p>
        </div>
      </Card>

      <Card>
        <CardHeader subtitle="Berlaku ke seluruh agen. Perubahan hanya oleh Owner." title="Gate Rules Otonom" />
        {!editable ? <p className="border-b bg-amber-50 px-4 py-2.5 font-sans text-xs text-amber-800 sm:px-5 dark:bg-amber-950/40 dark:text-amber-300">Hanya Owner yang dapat mengubah policy.</p> : null}

        <div className="grid gap-4 px-4 py-4 sm:px-5 lg:grid-cols-2">
          <div className="flex flex-col gap-3 rounded-md border bg-muted/40 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <div className="flex min-w-0 items-center gap-2">
              <PercentIcon className="size-4 shrink-0 text-muted-foreground" />
              <div className="flex min-w-0 flex-col">
                <label className="font-title text-sm font-semibold text-foreground" htmlFor="batas-diskon">
                  Batas Diskon Kasir
                </label>
                <span className="font-sans text-xs text-muted-foreground">POS &amp; Audit Agent • wajib PIN Owner</span>
              </div>
            </div>
            <PilihanAturan
              className="w-full sm:w-36"
              disabled={!editable}
              id="batas-diskon"
              onChange={setDiskon}
              opsi={opsiDiskon}
              value={diskon}
            />
          </div>

          <div className="flex flex-col gap-3 rounded-md border bg-muted/40 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <div className="flex min-w-0 items-center gap-2">
              <ReceiptTextIcon className="size-4 shrink-0 text-muted-foreground" />
              <div className="flex min-w-0 flex-col">
                <label className="font-title text-sm font-semibold text-foreground" htmlFor="batas-po">
                  Batas Nilai PO Pemasok
                </label>
                <span className="font-sans text-xs text-muted-foreground">Inventory Agent • wajib PIN Owner</span>
              </div>
            </div>
            <PilihanAturan
              className="w-full sm:w-40"
              disabled={!editable}
              id="batas-po"
              onChange={setPo}
              opsi={opsiPo}
              value={po}
            />
          </div>

          <div className="flex flex-col gap-3 rounded-md border bg-muted/40 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <div className="flex min-w-0 items-center gap-2">
              <MegaphoneIcon className="size-4 shrink-0 text-muted-foreground" />
              <div className="flex min-w-0 flex-col">
                <label className="font-title text-sm font-semibold text-foreground" htmlFor="batas-wa">
                  Batas Broadcast WhatsApp
                </label>
                <span className="font-sans text-xs text-muted-foreground">Sales &amp; WA Agent • cegah kirim ganda</span>
              </div>
            </div>
            <PilihanAturan
              className="w-full sm:w-36"
              disabled={!editable}
              id="batas-wa"
              onChange={setWa}
              opsi={opsiWa}
              value={wa}
            />
          </div>

          <div className="flex flex-col gap-3 rounded-md border bg-muted/40 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <div className="flex min-w-0 items-center gap-2">
              <WalletIcon className="size-4 shrink-0 text-muted-foreground" />
              <div className="flex min-w-0 flex-col">
                <label className="font-title text-sm font-semibold text-foreground" htmlFor="alert-biaya">
                  Alert Biaya Harian
                </label>
                <span className="font-sans text-xs text-muted-foreground">Pay-as-you-go • notifikasi saja</span>
              </div>
            </div>
            <PilihanAturan
              className="w-full sm:w-36"
              disabled={!editable}
              id="alert-biaya"
              onChange={setAlertBiaya}
              opsi={opsiAlertBiaya}
              value={alertBiaya}
            />
          </div>

          <div className="flex flex-col gap-3 rounded-md border bg-muted/40 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4 lg:col-span-2">
            <div className="flex min-w-0 items-center gap-2">
              <LockIcon className="size-4 shrink-0 text-muted-foreground" />
              <div className="flex min-w-0 flex-col">
                <span className="font-title text-sm font-semibold text-foreground">Kunci Mode Read-Only Lokal</span>
                <span className="font-sans text-xs text-muted-foreground">Anti ubah/hapus database Kasir lokal</span>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Badge tone="emerald">Terkunci</Badge>
              <Switch checked={readOnly} disabled={!editable} label="Kunci Mode Read-Only Lokal" onCheckedChange={setReadOnly} />
            </div>
          </div>
        </div>
      </Card>

      <section className="flex flex-col rounded-lg border bg-card px-5 pt-5 pb-2 shadow-sm lg:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
          <div className="flex items-center gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-md border bg-muted/40 p-1">
              <img
                alt="Ikon perisai hak akses BISA"
                className="size-full object-contain [image-rendering:pixelated]"
                height={44}
                src={HakAksesIllustration}
                width={44}
              />
            </div>
            <div className="flex flex-col">
              <h2 className="font-title text-base font-semibold tracking-tight text-foreground">
                Hak Akses &amp; Peran
              </h2>
              <span className="font-sans text-xs text-muted-foreground">
                {!session
                  ? "Masuk sebagai Owner untuk mengelola anggota staf workspace."
                  : bisaUndang
                    ? "Undangan dan perubahan anggota dikelola pemilik usaha; permintaan bergabung diperiksa di sini dan disegarkan otomatis."
                    : "Kamu terhubung ke workspace pemilik usaha ini sebagai staf. Hanya pemilik yang dapat mengelola anggota."}
              </span>
            </div>
          </div>
          {bisaUndang ? (
            formStafTerbuka ? (
              <ButtonSecondary disabled={mengirimUndangan} onClick={() => setFormStafTerbuka(false)} type="button">
                Batal
              </ButtonSecondary>
            ) : (
              <ButtonPrimary onClick={() => setFormStafTerbuka(true)} type="button">
                Tambah Staff
              </ButtonPrimary>
            )
          ) : null}
        </div>

        {session && role !== "owner" ? (
          <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-md border bg-muted/40 px-3 py-2.5">
            <div className="flex min-w-0 flex-col">
              <span className="font-label text-[10px] text-muted-foreground">Usaha</span>
              <span className="truncate font-sans text-sm font-medium text-foreground">{namaUsaha}</span>
            </div>
            <div className="flex min-w-0 flex-col">
              <span className="font-label text-[10px] text-muted-foreground">Ditugaskan oleh</span>
              <span className="truncate font-sans text-sm text-foreground">{owner?.name ?? "Pemilik usaha"}</span>
            </div>
            <div className="flex min-w-0 flex-col">
              <span className="font-label text-[10px] text-muted-foreground">Peran kamu</span>
              <span className="font-sans text-sm text-foreground">{roleLabel(role)}</span>
            </div>
          </div>
        ) : null}

        {!bisaUndang ? (
          <p className="mt-3 rounded-sm border border-amber-300 bg-amber-50 px-3 py-2 font-sans text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-300">
            {session
              ? "Hanya pemilik usaha yang dapat menambah staf baru. Kamu dapat melihat peran dan akses di workspace ini."
              : "Masuk sebagai Owner untuk mengelola anggota staf workspace."}
          </p>
        ) : null}

        {galat ? (
          <p className="mt-3 rounded-sm border border-amber-300 bg-amber-50 px-3 py-2 font-sans text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-300" role="alert">
            {galat}
          </p>
        ) : null}
        {galatUndangan ? (
          <p className="mt-3 rounded-sm border border-red-300 bg-red-50 px-3 py-2 font-sans text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300" role="alert">
            {galatUndangan}
          </p>
        ) : null}
        {suksesUndangan ? (
          <p className="mt-3 rounded-sm border border-emerald-300 bg-emerald-50 px-3 py-2 font-sans text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300">
            {suksesUndangan}
          </p>
        ) : null}
        {galatAnggota && !pinAnggota ? (
          <p className="mt-3 rounded-sm border border-red-300 bg-red-50 px-3 py-2 font-sans text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300" role="alert">
            {galatAnggota}
          </p>
        ) : null}
        {suksesAnggota ? (
          <p className="mt-3 rounded-sm border border-emerald-300 bg-emerald-50 px-3 py-2 font-sans text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300">
            {suksesAnggota}
          </p>
        ) : null}
        {linkTerakhir ? (
          <p className="mt-3 rounded-sm border bg-muted/40 px-3 py-2 font-label text-xs break-all text-muted-foreground">
            Tautan undangan: {linkTerakhir}
          </p>
        ) : null}

        <div className="overflow-x-auto">
          <table className="w-full min-w-160 border-collapse text-left">
            <thead>
              <tr className="border-b">
                <th className="py-3 pr-4" scope="col">
                  <span className="font-label text-xs text-muted-foreground">Nama</span>
                </th>
                <th className="px-3 py-3" scope="col">
                  <span className="font-label text-xs text-muted-foreground">Email</span>
                </th>
                <th className="px-3 py-3" scope="col">
                  <span className="font-label text-xs text-muted-foreground">Kedudukan</span>
                </th>
                <th className="px-3 py-3" scope="col">
                  <span className="font-label text-xs text-muted-foreground">Status</span>
                </th>
                <th className="py-3 pl-3" scope="col">
                  <span className="font-label text-xs text-muted-foreground">Akses</span>
                </th>
                {bisaUndang ? (
                  <th className="px-3 py-3" scope="col">
                    <span className="font-label text-xs text-muted-foreground">Aksi</span>
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody className="divide-y">
              {owner ? (
                <tr>
                  <td className="py-3.5 pr-4">
                    <span className="inline-flex items-center gap-1.5 font-sans text-sm font-medium text-foreground">
                      <LockIcon className="size-3.5 text-muted-foreground" />
                      {owner.name}
                    </span>
                  </td>
                  <td className="px-3 py-3.5">
                    <span className="font-label text-xs text-muted-foreground">
                      {izin.canManageUsers ? owner.email : "—"}
                    </span>
                  </td>
                  <td className="px-3 py-3.5">
                    <span className="inline-flex items-center rounded-sm border border-blue-200 bg-blue-50 px-2 py-0.5 font-label text-xs text-blue-700 dark:border-blue-900 dark:bg-blue-950 dark:text-blue-300">Pemilik Usaha</span>
                  </td>
                  <td className="px-3 py-3.5">
                    <span className="font-label text-xs text-emerald-700 dark:text-emerald-300">{owner.is_active ? "Aktif" : "Nonaktif"}</span>
                  </td>
                  <td className="py-3.5 pl-3">
                    <span className="font-sans text-sm text-muted-foreground">Akses penuh ke semua pengaturan</span>
                  </td>
                  {bisaUndang ? (
                    <td className="px-3 py-3.5">
                      <span className="font-sans text-sm text-muted-foreground">—</span>
                    </td>
                  ) : null}
                </tr>
              ) : null}

              {formStafTerbuka ? (
                <tr>
                  <td className="px-3 py-3" colSpan={kolomAnggota}>
                    <form className="flex flex-col gap-3" onSubmit={kirimUndangan}>
                      <div className="flex flex-wrap items-end gap-2">
                        <label className="flex min-w-50 flex-1 flex-col gap-1">
                          <span className="font-label text-xs text-foreground">Email Staf</span>
                          <Input disabled={!bisaUndang || mengirimUndangan} onChange={(event) => setEmailStaf(event.target.value)} placeholder="nama@email.com" required type="email" value={emailStaf} />
                        </label>
                        <ButtonPrimary disabled={!bisaUndang || mengirimUndangan} type="submit">
                          {mengirimUndangan ? "Mengirim…" : "Kirim Undangan"}
                        </ButtonPrimary>
                      </div>
                      <div className="flex flex-wrap items-center gap-4">
                        <span className="font-label text-xs text-muted-foreground">Izin akses staf:</span>
                        <Checkbox
                          checked={izinStaf.stok}
                          disabled={!bisaUndang || mengirimUndangan}
                          label="Stok"
                          onChange={(event) =>
                            setIzinStaf((prev) => ({
                              ...prev,
                              stok: event.target.checked,
                            }))
                          }
                        />
                        <Checkbox
                          checked={izinStaf.transaksi}
                          disabled={!bisaUndang || mengirimUndangan}
                          label="Transaksi"
                          onChange={(event) =>
                            setIzinStaf((prev) => ({
                              ...prev,
                              transaksi: event.target.checked,
                            }))
                          }
                        />
                        <Checkbox
                          checked={izinStaf.tagihan}
                          disabled={!bisaUndang || mengirimUndangan}
                          label="Tagihan"
                          onChange={(event) =>
                            setIzinStaf((prev) => ({
                              ...prev,
                              tagihan: event.target.checked,
                            }))
                          }
                        />
                      </div>
                    </form>
                  </td>
                </tr>
              ) : null}

              {!session && anggota.length === 0
                ? akses.map((a) => (
                    <tr className="font-sans text-sm text-foreground" key={a.peran}>
                      <td className="px-3 py-3.5">
                        <span className="inline-flex items-center gap-1.5">
                          {a.terkunci ? <LockIcon className="size-3.5 text-muted-foreground" /> : null}
                          {a.peran}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 font-label text-xs text-muted-foreground">—</td>
                      <td className="px-3 py-3.5">
                        <span
                          className={a.terkunci ? "inline-flex items-center rounded-sm border border-blue-200 bg-blue-50 px-2 py-0.5 font-label text-xs text-blue-700 dark:border-blue-900 dark:bg-blue-950 dark:text-blue-300" : "inline-flex items-center rounded-sm border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-label text-xs text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300"}
                        >
                          {a.terkunci ? "Pemilik Usaha" : "Staf"}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 font-label text-xs text-emerald-700 dark:text-emerald-300">Aktif</td>
                      <td className="px-3 py-3.5 text-muted-foreground">
                        {a.bacaPos} • {a.approve} • {a.ubahPolicy}
                      </td>
                    </tr>
                  ))
                : staf.map((item) => (
                    <Fragment key={item.id}>
                      <tr className="font-sans text-sm text-foreground">
                        <td className="px-3 py-3.5">{item.name}</td>
                        <td className="px-3 py-3.5 font-label text-xs text-muted-foreground">{item.email}</td>
                        <td className="px-3 py-3.5">
                          <span className="inline-flex items-center rounded-sm border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-label text-xs text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300">Staf</span>
                        </td>
                        <td className={item.is_active ? "px-3 py-3.5 font-label text-xs text-emerald-700 dark:text-emerald-300" : "px-3 py-3.5 font-label text-xs text-muted-foreground"}>{item.is_active ? "Aktif" : "Nonaktif"}</td>
                        <td className="px-3 py-3.5 text-muted-foreground">Operasional harian &amp; tugas agen, tanpa kelola pengguna/aturan</td>
                        {bisaUndang ? (
                          <td className="px-3 py-3.5">
                            {konfirmasiHapus === item.id ? (
                              <div className="flex flex-wrap items-center gap-2">
                                <ButtonDanger
                                  aria-label={`Ya, hapus ${item.name}`}
                                  className="px-2.5 py-1 text-xs"
                                  disabled={menghapusAnggota === item.id}
                                  onClick={() => mintaPinHapusAnggota(item)}
                                  type="button"
                                >
                                  Hapus dengan PIN
                                </ButtonDanger>
                                <ButtonSecondary
                                  className="px-2.5 py-1 text-xs"
                                  disabled={menghapusAnggota === item.id}
                                  onClick={() => setKonfirmasiHapus(null)}
                                  type="button"
                                >
                                  Batal
                                </ButtonSecondary>
                              </div>
                            ) : (
                              <div className="flex flex-wrap items-center gap-2">
                                <ButtonSecondary
                                  aria-label={`Edit ${item.name}`}
                                  className="px-2.5 py-1 text-xs"
                                  disabled={menyimpanAnggota}
                                  onClick={() => mulaiEditStaff(item)}
                                  type="button"
                                >
                                  Edit
                                </ButtonSecondary>
                                <ButtonDanger
                                  aria-label={`Hapus ${item.name}`}
                                  className="px-2.5 py-1 text-xs"
                                  disabled={menghapusAnggota !== null}
                                  onClick={() => {
                                    setKonfirmasiHapus(item.id);
                                    setMengeditStaff(null);
                                    setGalatAnggota(null);
                                    setSuksesAnggota(null);
                                  }}
                                  type="button"
                                >
                                  Hapus
                                </ButtonDanger>
                              </div>
                            )}
                          </td>
                        ) : null}
                      </tr>
                      {mengeditStaff?.id === item.id ? (
                        <tr>
                          <td className="px-3 py-3" colSpan={kolomAnggota}>
                            <form className="flex flex-col gap-3" onSubmit={simpanAnggota}>
                              <div className="flex flex-wrap items-end gap-2">
                                <label className="flex min-w-44 flex-1 flex-col gap-1">
                                  <span className="font-label text-xs text-foreground">Nama Staf</span>
                                  <Input
                                    disabled={menyimpanAnggota}
                                    maxLength={100}
                                    onChange={(event) => setEditNamaStaff(event.target.value)}
                                    required
                                    value={editNamaStaff}
                                  />
                                </label>
                                <label className="flex min-w-52 flex-1 flex-col gap-1">
                                  <span className="font-label text-xs text-foreground">Email Staf</span>
                                  <Input
                                    disabled={menyimpanAnggota}
                                    onChange={(event) => setEditEmailStaff(event.target.value)}
                                    required
                                    type="email"
                                    value={editEmailStaff}
                                  />
                                </label>
                                <label className="flex min-w-52 flex-1 flex-col gap-1">
                                  <span className="font-label text-xs text-foreground">Kata Sandi Baru (Opsional)</span>
                                  <Input
                                    disabled={menyimpanAnggota}
                                    minLength={8}
                                    onChange={(event) => setEditSandiStaff(event.target.value)}
                                    placeholder="Biarkan kosong bila tetap"
                                    type="password"
                                    value={editSandiStaff}
                                  />
                                </label>
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                <ButtonPrimary
                                  aria-label={`Simpan perubahan ${item.name}`}
                                  disabled={menyimpanAnggota}
                                  type="submit"
                                >
                                  {menyimpanAnggota ? "Menyimpan…" : "Simpan"}
                                </ButtonPrimary>
                                <ButtonSecondary
                                  aria-label={`Batal edit ${item.name}`}
                                  disabled={menyimpanAnggota}
                                  onClick={batalEditStaff}
                                  type="button"
                                >
                                  Batal
                                </ButtonSecondary>
                              </div>
                            </form>
                          </td>
                        </tr>
                      ) : null}
                    </Fragment>
                  ))}
              {izin.canManageUsers && session && staf.length === 0 ? (
                <tr>
                  <td className="px-3 py-4 font-sans text-sm text-muted-foreground" colSpan={kolomAnggota}>
                    Belum ada staf yang terdaftar.
                  </td>
                </tr>
              ) : null}
              {!izin.canManageUsers
                ? stafRingkas.map((item) => (
                    <tr className="font-sans text-sm text-foreground" key={item.id}>
                      <td className="px-3 py-3.5">
                        <span className="inline-flex items-center gap-1.5">
                          <UserRoundIcon className="size-3.5 text-muted-foreground" />
                          {item.name}
                          {item.is_self ? <span className="font-label text-[10px] text-muted-foreground">(kamu)</span> : null}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 font-label text-xs text-muted-foreground">—</td>
                      <td className="px-3 py-3.5">
                        <span
                          className={
                            item.role === "pending"
                              ? "inline-flex items-center rounded-sm border border-amber-200 bg-amber-50 px-2 py-0.5 font-label text-xs text-amber-700 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300"
                              : "inline-flex items-center rounded-sm border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-label text-xs text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300"
                          }
                        >
                          {item.role === "pending" ? "Menunggu Persetujuan" : "Staf"}
                        </span>
                      </td>
                      <td className={item.is_active ? "px-3 py-3.5 font-label text-xs text-emerald-700 dark:text-emerald-300" : "px-3 py-3.5 font-label text-xs text-muted-foreground"}>
                        {item.is_active ? "Aktif" : "Nonaktif"}
                      </td>
                      <td className="px-3 py-3.5 text-muted-foreground">Operasional harian &amp; tugas agen</td>
                    </tr>
                  ))
                : null}
              {!izin.canManageUsers && stafLainRingkas.length === 0 ? (
                <tr>
                  <td className="px-3 py-4 font-sans text-sm text-muted-foreground" colSpan={kolomAnggota}>
                    Kamu satu-satunya staf di workspace ini.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        {galatJoin && joinRequests.length > 0 ? (
          <p className="mt-3 rounded-sm border border-red-300 bg-red-50 px-3 py-2 font-sans text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300" role="alert">
            {galatJoin}
          </p>
        ) : null}
        {joinRequests.length > 0 ? (
          <div className="border-t py-3">
            <p className="font-label text-xs text-muted-foreground">Permintaan bergabung menunggu persetujuan</p>
            <ul className="mt-2 flex flex-col gap-3">
              {joinRequests.map((item) => (
                <li className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-3" key={item.id}>
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="font-sans text-sm font-medium text-foreground">{item.name}</span>
                    <span className="font-label text-xs text-muted-foreground">
                      {item.email} • meminta bergabung{" "}
                      {new Date(item.requested_at).toLocaleString("id-ID", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <ButtonPrimary disabled={!bisaUndang || memprosesJoin !== null} onClick={() => void tinjauJoinRequest(item.id, "approve")} type="button">
                      {memprosesJoin === item.id ? "Memproses…" : "Setujui"}
                    </ButtonPrimary>
                    <ButtonSecondary disabled={!bisaUndang || memprosesJoin !== null} onClick={() => void tinjauJoinRequest(item.id, "reject")} type="button">
                      Tolak
                    </ButtonSecondary>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {undanganMenunggu.length > 0 ? (
          <div className="border-t py-3">
            <p className="font-label text-xs text-muted-foreground">Undangan menunggu diterima</p>
            <ul className="mt-2 flex flex-col gap-1.5">
              {undanganMenunggu.map((item) => (
                <li className="flex flex-wrap items-center gap-x-2 gap-y-1 font-sans text-sm text-foreground" key={item.id}>
                  <span>{item.email}</span>
                  <span className="font-label text-xs text-muted-foreground">
                    • {item.permissions.length > 0 ? item.permissions.map((kunci) => labelIzin[kunci] ?? kunci).join(", ") : "Akses dasar staf"} • berlaku sampai{" "}
                    {new Date(item.expires_at).toLocaleString("id-ID", {
                      day: "numeric",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      <Card>
        <CardHeader subtitle="Keamanan PIN dan identitas perangkat ini." title="Critical Security" />
        <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-md border bg-muted/40">
              <MonitorIcon className="size-4 text-muted-foreground" />
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="font-label text-xs text-foreground">{namaPerangkat}</span>
              <Badge tone="emerald">
                <KeyRoundIcon className="size-3" />
                PIN 4-Digit Aktif
              </Badge>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ButtonSecondary
              disabled
              title="Belum tersedia di server"
              type="button"
            >
              Ubah PIN Owner
            </ButtonSecondary>
            <ButtonDanger
              disabled={!editable || !session || memutusPerangkat}
              onClick={() => void putuskanDesktop()}
              type="button"
            >
              {memutusPerangkat ? "Memutuskan…" : "Putuskan Desktop"}
            </ButtonDanger>
          </div>
        </div>
        {galatPerangkat ? (
          <p className="border-t bg-red-50 px-4 py-2.5 font-sans text-xs text-red-700 sm:px-5 dark:bg-red-950/40 dark:text-red-300" role="alert">
            {galatPerangkat}
          </p>
        ) : null}
      </Card>
      <ApprovalPinDialog
        deskripsi={
          pinAnggota
            ? `Hapus staf ${pinAnggota.nama} dari workspace. PIN Owner 4 digit diperlukan untuk mengonfirmasi.`
            : ""
        }
        galat={galatPinAnggota ?? (pinAnggota ? galatAnggota : null)}
        judul="Konfirmasi Hapus Staf"
        konfirmasiLabel="Hapus Staf"
        onBatal={() => {
          setPinAnggota(null);
          setGalatPinAnggota(null);
        }}
        onKonfirmasi={(pin) => void konfirmasiPinAnggota(pin)}
        proses={menyimpanAnggota || menghapusAnggota !== null}
        open={pinAnggota !== null}
      />
    </div>
  );
}
