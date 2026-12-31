import { HashIcon, KeyRoundIcon, LockIcon, MegaphoneIcon, MonitorIcon, PercentIcon, ReceiptTextIcon, ShieldCheckIcon, StoreIcon, UserRoundIcon, WalletIcon } from "lucide-react";
import { Fragment, type FormEvent, useCallback, useEffect, useState } from "react";
import { ApprovalPinDialog } from "@/components/approval-pin-dialog";
import { ButtonDanger, ButtonPrimary, ButtonSecondary } from "@/components/pixel-button";
import { Badge, Card, CardHeader } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { SelectBasic } from "@/components/ui/select-basic";
import { Switch } from "@/components/ui/switch";
import { type ApiSession, clearSession, createInvitationRequest, deleteUserRequest, type InvitationItem, type JoinRequest, listDevicesRequest, listInvitationsRequest, listJoinRequestsRequest, listMembersRequest, listUsersRequest, reviewJoinRequestRequest, revokeDeviceRequest, updateStoreProfileRequest, updateUserRequest, type UserItem, type WorkspaceMember } from "@/lib/api";
import { useNamaPerangkat } from "@/lib/perangkat";
import { type OwnerAction, validateApprovalPin } from "@/lib/gate";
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
            name: "Pemilik Usaha",
            email: session.store?.name ?? "Pemilik workspace ini",
            is_active: true,
          }
        : null;
  const staf = anggota.filter((u) => u.role !== "owner" && u.role !== "pending");
  const stafRingkas = rekanTim.filter((u) => u.role !== "owner");
  const stafLainRingkas = stafRingkas.filter((u) => !u.is_self);
  const emailTerdaftar = new Set(anggota.map((u) => u.email.toLowerCase()));
  const undanganMenunggu = undangan.filter((u) => !emailTerdaftar.has(u.email.toLowerCase()) && new Date(u.expires_at).getTime() > Date.now());
  const namaUsaha = toko?.name ?? session?.store?.name ?? "Warung Bakso Berkah";
  const infoToko = [toko?.type, toko?.address].filter(Boolean).join(" • ");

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
  const [pinJoinRequest, setPinJoinRequest] = useState<{
    id: string;
    decision: "approve" | "reject";
    name: string;
  } | null>(null);
  const [galatPinJoinRequest, setGalatPinJoinRequest] = useState<string | null>(null);
  const [formStafTerbuka, setFormStafTerbuka] = useState(false);
  const bisaUndang = editable && Boolean(session);
  const kolomAnggota = bisaUndang ? 6 : 5;

  const [editIdentitas, setEditIdentitas] = useState(false);
  const [namaUsahaInput, setNamaUsahaInput] = useState("");
  const [jenisUsaha, setJenisUsaha] = useState("");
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
  // Aksi owner (simpan/hapus staf) yang menunggu konfirmasi PIN 4 digit.
  const [pinAnggota, setPinAnggota] = useState<{
    aksi: Extract<OwnerAction, "staff-edit" | "staff-delete">;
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
      return true;
    } catch (error) {
      setGalatJoin(error instanceof Error ? error.message : "Gagal memproses permintaan bergabung.");
      return false;
    } finally {
      setMemprosesJoin(null);
    }
  };

  function mintaPinJoin(item: JoinRequest, decision: "approve" | "reject") {
    setGalatJoin(null);
    setGalatPinJoinRequest(null);
    setPinJoinRequest({ id: item.id, decision, name: item.name });
  }

  async function konfirmasiPinJoin(pin: string) {
    if (!pinJoinRequest) return;
    const hasil = validateApprovalPin(
      role,
      pin,
      pinJoinRequest.decision === "approve" ? "join-approve" : "join-reject",
    );
    if (!hasil.ok) {
      setGalatPinJoinRequest(hasil.error);
      return;
    }
    setGalatPinJoinRequest(null);
    const berhasil = await tinjauJoinRequest(pinJoinRequest.id, pinJoinRequest.decision);
    if (berhasil) setPinJoinRequest(null);
  }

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
    setJenisUsaha(toko?.type ?? session?.store?.type ?? "");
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
    const type = jenisUsaha.trim();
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

  // Setujui aksi kelola staf: hanya berjalan setelah PIN Owner 4 digit valid.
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

  function mintaPinSimpanAnggota(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!mengeditStaff) return;
    setGalatAnggota(null);
    setSuksesAnggota(null);
    setGalatPinAnggota(null);
    setPinAnggota({
      aksi: "staff-edit",
      id: mengeditStaff.id,
      nama: mengeditStaff.name,
      terapkan: () => terapkanSimpanAnggota(),
    });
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
        <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-5 sm:py-5">
          <div className="flex min-w-0 flex-col gap-1">
            <span className="font-label text-xs text-muted-foreground">Workspace Identity</span>
            <h1 className="wrap-break-word font-title text-fluid-page font-semibold tracking-tight text-foreground">{namaUsaha}</h1>
            {infoToko ? (
              <span className="font-sans text-xs text-muted-foreground">{infoToko}</span>
            ) : null}
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="emerald">
                <LockIcon className="size-3" />
                Enkripsi lokal aktif
              </Badge>
              <Badge tone="blue">
                <ShieldCheckIcon className="size-3" />
                Otoritas Penuh
              </Badge>
              <Badge tone="slate">
                <HashIcon className="size-3" />
                Integritas Hash
              </Badge>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-label text-xs text-muted-foreground">2 agen aktif • 5 aturan otonomi</span>
            {editable && session ? (
              <ButtonSecondary
                className="px-3 py-1.5 text-xs"
                disabled={menyimpanIdentitas}
                onClick={bukaEditIdentitas}
                type="button"
              >
                Edit Identitas
              </ButtonSecondary>
            ) : null}
          </div>
        </div>
        {editIdentitas ? (
          <form
            className="flex flex-col gap-3 border-t px-4 py-4 sm:px-5"
            noValidate
            onSubmit={simpanIdentitas}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1">
                <span className="font-label text-xs text-foreground">Nama Usaha</span>
                <Input
                  disabled={menyimpanIdentitas}
                  maxLength={255}
                  onChange={(event) => setNamaUsahaInput(event.target.value)}
                  value={namaUsahaInput}
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-xs text-foreground">Jenis Usaha</span>
                <Input
                  disabled={menyimpanIdentitas}
                  maxLength={100}
                  onChange={(event) => setJenisUsaha(event.target.value)}
                  placeholder="Contoh: ritel atau jasa"
                  value={jenisUsaha}
                />
              </label>
              <label className="flex flex-col gap-1 sm:col-span-2">
                <span className="font-label text-xs text-foreground">Alamat (Opsional)</span>
                <Input
                  disabled={menyimpanIdentitas}
                  maxLength={500}
                  onChange={(event) => setAlamatUsaha(event.target.value)}
                  placeholder="Alamat usaha"
                  value={alamatUsaha}
                />
              </label>
            </div>
            {galatIdentitas ? (
              <p className="font-sans text-xs text-red-700 dark:text-red-300" role="alert">
                {galatIdentitas}
              </p>
            ) : null}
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
            <SelectBasic className="w-full sm:w-36" disabled={!editable} id="batas-diskon" onChange={(e) => setDiskon(e.target.value)} value={diskon}>
              <option value="10">10% / struk</option>
              <option value="20">20% / struk</option>
              <option value="30">30% / struk</option>
              <option value="50">50% / struk</option>
            </SelectBasic>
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
            <SelectBasic className="w-full sm:w-40" disabled={!editable} id="batas-po" onChange={(e) => setPo(e.target.value)} value={po}>
              <option value="250000">Rp 250.000</option>
              <option value="500000">Rp 500.000</option>
              <option value="1000000">Rp 1.000.000</option>
            </SelectBasic>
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
            <SelectBasic className="w-full sm:w-36" disabled={!editable} id="batas-wa" onChange={(e) => setWa(e.target.value)} value={wa}>
              <option value="5">5 kontak</option>
              <option value="10">10 kontak</option>
              <option value="25">25 kontak</option>
            </SelectBasic>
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
            <SelectBasic className="w-full sm:w-36" disabled={!editable} id="alert-biaya" onChange={(e) => setAlertBiaya(e.target.value)} value={alertBiaya}>
              <option value="15000">Rp 15.000/hr</option>
              <option value="25000">Rp 25.000/hr</option>
              <option value="50000">Rp 50.000/hr</option>
            </SelectBasic>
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

      <Card>
        <CardHeader
          action={
            bisaUndang ? (
              formStafTerbuka ? (
                <ButtonSecondary disabled={mengirimUndangan} onClick={() => setFormStafTerbuka(false)} type="button">
                  Batal
                </ButtonSecondary>
              ) : (
                <ButtonPrimary onClick={() => setFormStafTerbuka(true)} type="button">
                  Tambah Staff
                </ButtonPrimary>
              )
            ) : undefined
          }
          subtitle="Hak akses per peran untuk data lokal dan keputusan gate."
          title="Hak Akses & Peran"
        />
        {!bisaUndang ? (
          <p className="border-b bg-amber-50 px-4 py-2.5 font-sans text-xs text-amber-800 sm:px-5 dark:bg-amber-950/40 dark:text-amber-300">
            {session
              ? "Hanya pemilik usaha yang dapat menambah staf baru. Kamu dapat melihat peran dan akses di workspace ini."
              : "Masuk sebagai Owner untuk mengelola anggota staf workspace."}
          </p>
        ) : null}
        {session ? (
          <div className="flex flex-col gap-2 border-b bg-muted/30 px-4 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-6 sm:px-5">
            <div className="flex min-w-0 items-center gap-2">
              <StoreIcon className="size-4 shrink-0 text-muted-foreground" />
              <div className="flex min-w-0 flex-col">
                <span className="font-label text-[10px] text-muted-foreground">Usaha</span>
                <span className="truncate font-title text-sm font-semibold text-foreground">
                  {toko?.name ?? session.store?.name ?? "—"}
                </span>
              </div>
            </div>
            <div className="flex min-w-0 items-center gap-2">
              <UserRoundIcon className="size-4 shrink-0 text-muted-foreground" />
              <div className="flex min-w-0 flex-col">
                <span className="font-label text-[10px] text-muted-foreground">Ditugaskan oleh</span>
                <span className="truncate font-sans text-sm text-foreground">
                  {izin.canManageUsers
                    ? "Kamu sendiri (pemilik usaha)"
                    : (owner?.name ?? "Pemilik usaha")}
                  {!izin.canManageUsers && owner?.email && owner.email !== namaUsaha ? (
                    <span className="ml-1.5 font-label text-[10px] text-muted-foreground">{owner.email}</span>
                  ) : null}
                </span>
              </div>
            </div>
            <div className="flex min-w-0 items-center gap-2">
              <ShieldCheckIcon className="size-4 shrink-0 text-muted-foreground" />
              <div className="flex min-w-0 flex-col">
                <span className="font-label text-[10px] text-muted-foreground">Peran kamu</span>
                <span className="font-sans text-sm text-foreground">{roleLabel(role)}</span>
              </div>
            </div>
            {infoToko ? (
              <span className="font-sans text-xs text-muted-foreground">{infoToko}</span>
            ) : null}
          </div>
        ) : null}
        {galat ? (
          <p className="border-b bg-amber-50 px-4 py-2.5 font-sans text-xs text-amber-800 sm:px-5 dark:bg-amber-950/40 dark:text-amber-300" role="alert">
            {galat}
          </p>
        ) : null}
        {galatUndangan ? (
          <p className="border-b bg-red-50 px-4 py-2.5 font-sans text-xs text-red-700 sm:px-5 dark:bg-red-950/40 dark:text-red-300" role="alert">
            {galatUndangan}
          </p>
        ) : null}
        {suksesUndangan ? <p className="border-b bg-emerald-50 px-4 py-2.5 font-sans text-xs text-emerald-700 sm:px-5 dark:bg-emerald-950/40 dark:text-emerald-300">{suksesUndangan}</p> : null}
        {galatAnggota && !pinAnggota ? (
          <p className="border-b bg-red-50 px-4 py-2.5 font-sans text-xs text-red-700 sm:px-5 dark:bg-red-950/40 dark:text-red-300" role="alert">
            {galatAnggota}
          </p>
        ) : null}
        {suksesAnggota ? <p className="border-b bg-emerald-50 px-4 py-2.5 font-sans text-xs text-emerald-700 sm:px-5 dark:bg-emerald-950/40 dark:text-emerald-300">{suksesAnggota}</p> : null}
        {linkTerakhir ? <p className="border-b bg-muted/40 px-4 py-2.5 font-label text-xs break-all text-muted-foreground sm:px-5">Tautan undangan: {linkTerakhir}</p> : null}
        <div className="overflow-x-auto">
          <table className="w-full min-w-160 text-left">
            <thead>
              <tr className="border-b font-label text-xs text-muted-foreground">
                <th className="px-5 py-2 font-normal">Nama</th>
                <th className="px-5 py-2 font-normal">{izin.canManageUsers ? "Email" : "Usaha"}</th>
                <th className="px-5 py-2 font-normal">Kedudukan</th>
                <th className="px-5 py-2 font-normal">Status</th>
                <th className="px-5 py-2 font-normal">Akses</th>
                {bisaUndang ? <th className="px-5 py-2 font-normal">Aksi</th> : null}
              </tr>
            </thead>
            <tbody>
              {owner ? (
                <tr className="border-b font-sans text-sm text-foreground">
                  <td className="px-5 py-2.5">
                    <span className="inline-flex items-center gap-1.5">
                      <LockIcon className="size-3.5 text-muted-foreground" />
                      {owner.name}
                    </span>
                  </td>
                  <td className="px-5 py-2.5 font-label text-xs text-muted-foreground">{owner.email}</td>
                  <td className="px-5 py-2.5">
                    <span className="inline-flex items-center rounded-sm border border-blue-200 bg-blue-50 px-2 py-0.5 font-label text-xs text-blue-700 dark:border-blue-900 dark:bg-blue-950 dark:text-blue-300">Pemilik Usaha</span>
                  </td>
                  <td className="px-5 py-2.5 font-label text-xs text-emerald-700 dark:text-emerald-300">{owner.is_active ? "Aktif" : "Nonaktif"}</td>
                  <td className="px-5 py-2.5 text-muted-foreground">Akses penuh ke semua pengaturan</td>
                  {bisaUndang ? <td className="px-5 py-2.5 text-muted-foreground">—</td> : null}
                </tr>
              ) : null}

              {formStafTerbuka ? (
                <tr className="border-b">
                  <td className="px-5 py-3" colSpan={kolomAnggota}>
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
                    <tr className="border-b font-sans text-sm text-foreground last:border-0" key={a.peran}>
                      <td className="px-5 py-2.5">
                        <span className="inline-flex items-center gap-1.5">
                          {a.terkunci ? <LockIcon className="size-3.5 text-muted-foreground" /> : null}
                          {a.peran}
                        </span>
                      </td>
                      <td className="px-5 py-2.5 font-label text-xs text-muted-foreground">—</td>
                      <td className="px-5 py-2.5">
                        <span
                          className={a.terkunci ? "inline-flex items-center rounded-sm border border-blue-200 bg-blue-50 px-2 py-0.5 font-label text-xs text-blue-700 dark:border-blue-900 dark:bg-blue-950 dark:text-blue-300" : "inline-flex items-center rounded-sm border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-label text-xs text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300"}
                        >
                          {a.terkunci ? "Pemilik Usaha" : "Staf"}
                        </span>
                      </td>
                      <td className="px-5 py-2.5 font-label text-xs text-emerald-700 dark:text-emerald-300">Aktif</td>
                      <td className="px-5 py-2.5 text-muted-foreground">
                        {a.bacaPos} • {a.approve} • {a.ubahPolicy}
                      </td>
                    </tr>
                  ))
                : staf.map((item) => (
                    <Fragment key={item.id}>
                      <tr className="border-b font-sans text-sm text-foreground last:border-0">
                        <td className="px-5 py-2.5">{item.name}</td>
                        <td className="px-5 py-2.5 font-label text-xs text-muted-foreground">{item.email}</td>
                        <td className="px-5 py-2.5">
                          <span className="inline-flex items-center rounded-sm border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-label text-xs text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300">Staf</span>
                        </td>
                        <td className={item.is_active ? "px-5 py-2.5 font-label text-xs text-emerald-700 dark:text-emerald-300" : "px-5 py-2.5 font-label text-xs text-muted-foreground"}>{item.is_active ? "Aktif" : "Nonaktif"}</td>
                        <td className="px-5 py-2.5 text-muted-foreground">Operasional harian &amp; tugas agen, tanpa kelola pengguna/aturan</td>
                        {bisaUndang ? (
                          <td className="px-5 py-2.5">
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
                        <tr className="border-b">
                          <td className="px-5 py-3" colSpan={kolomAnggota}>
                            <form className="flex flex-col gap-3" onSubmit={mintaPinSimpanAnggota}>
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
                  <td className="px-5 py-4 font-sans text-sm text-muted-foreground" colSpan={kolomAnggota}>
                    Belum ada staf yang terdaftar.
                  </td>
                </tr>
              ) : null}
              {!izin.canManageUsers
                ? stafRingkas.map((item) => (
                    <tr className="border-b font-sans text-sm text-foreground last:border-0" key={item.id}>
                      <td className="px-5 py-2.5">
                        <span className="inline-flex items-center gap-1.5">
                          <UserRoundIcon className="size-3.5 text-muted-foreground" />
                          {item.name}
                          {item.is_self ? <span className="font-label text-[10px] text-muted-foreground">(kamu)</span> : null}
                        </span>
                      </td>
                      <td className="px-5 py-2.5 font-label text-xs text-muted-foreground">{namaUsaha}</td>
                      <td className="px-5 py-2.5">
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
                      <td className={item.is_active ? "px-5 py-2.5 font-label text-xs text-emerald-700 dark:text-emerald-300" : "px-5 py-2.5 font-label text-xs text-muted-foreground"}>
                        {item.is_active ? "Aktif" : "Nonaktif"}
                      </td>
                      <td className="px-5 py-2.5 text-muted-foreground">Operasional harian &amp; tugas agen</td>
                    </tr>
                  ))
                : null}
              {!izin.canManageUsers && stafLainRingkas.length === 0 ? (
                <tr>
                  <td className="px-5 py-4 font-sans text-sm text-muted-foreground" colSpan={kolomAnggota}>
                    Kamu satu-satunya staf di workspace ini.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        {galatJoin && joinRequests.length > 0 ? (
          <p className="border-t bg-red-50 px-4 py-2.5 font-sans text-xs text-red-700 sm:px-5 dark:bg-red-950/40 dark:text-red-300" role="alert">
            {galatJoin}
          </p>
        ) : null}
        {joinRequests.length > 0 ? (
          <div className="border-t px-4 py-3 sm:px-5">
            <span className="font-label text-xs text-muted-foreground">Menunggu Persetujuan Owner ({joinRequests.length})</span>
            <ul className="mt-2 flex flex-col gap-2">
              {joinRequests.map((item) => (
                <li className="flex flex-wrap items-center justify-between gap-3 rounded-md border bg-muted/40 px-3 py-2" key={item.id}>
                  <div className="flex min-w-0 flex-col">
                    <span className="font-title text-sm font-semibold text-foreground">{item.name}</span>
                    <span className="font-sans text-xs text-muted-foreground">
                      {item.email} • mengajukan {new Date(item.requested_at).toLocaleString("id-ID")}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <ButtonSecondary disabled={!bisaUndang || memprosesJoin !== null} onClick={() => mintaPinJoin(item, "reject")} type="button">
                      Tolak
                    </ButtonSecondary>
                    <ButtonPrimary disabled={!bisaUndang || memprosesJoin !== null} onClick={() => mintaPinJoin(item, "approve")} type="button">
                      {memprosesJoin === item.id ? "Memproses…" : "Setujui"}
                    </ButtonPrimary>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {undanganMenunggu.length > 0 ? (
          <div className="border-t px-4 py-3 sm:px-5">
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
      </Card>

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
          pinJoinRequest
            ? pinJoinRequest.decision === "approve"
              ? `Setujui permintaan bergabung ${pinJoinRequest.name}. PIN Owner 4 digit prototipe diperlukan untuk konfirmasi.`
              : `Tolak permintaan bergabung ${pinJoinRequest.name}. PIN Owner 4 digit prototipe diperlukan untuk konfirmasi.`
            : ""
        }
        galat={galatPinJoinRequest ?? (pinJoinRequest ? galatJoin : null)}
        judul={pinJoinRequest?.decision === "reject" ? "Konfirmasi Tolak Staf" : "Konfirmasi Setujui Staf"}
        konfirmasiLabel={pinJoinRequest?.decision === "reject" ? "Tolak Permintaan" : "Setujui Permintaan"}
        onBatal={() => {
          setPinJoinRequest(null);
          setGalatPinJoinRequest(null);
        }}
        onKonfirmasi={(pin) => void konfirmasiPinJoin(pin)}
        proses={memprosesJoin !== null}
        open={pinJoinRequest !== null}
      />
      <ApprovalPinDialog
        deskripsi={
          pinAnggota
            ? pinAnggota.aksi === "staff-delete"
              ? `Hapus staf ${pinAnggota.nama} dari workspace. PIN Owner 4 digit diperlukan untuk mengonfirmasi.`
              : `Simpan perubahan data staf ${pinAnggota.nama}. PIN Owner 4 digit diperlukan untuk mengonfirmasi.`
            : ""
        }
        galat={galatPinAnggota ?? (pinAnggota ? galatAnggota : null)}
        judul={pinAnggota?.aksi === "staff-delete" ? "Konfirmasi Hapus Staf" : "Konfirmasi Edit Staf"}
        konfirmasiLabel={pinAnggota?.aksi === "staff-delete" ? "Hapus Staf" : "Simpan Perubahan"}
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
