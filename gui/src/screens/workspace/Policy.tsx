import { HashIcon, KeyRoundIcon, LockIcon, MegaphoneIcon, MonitorIcon, PercentIcon, ReceiptTextIcon, ShieldCheckIcon, WalletIcon } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { ButtonDanger, ButtonPrimary, ButtonSecondary } from "@/components/pixel-button";
import { Badge, Card, CardHeader } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { SelectBasic } from "@/components/ui/select-basic";
import { Switch } from "@/components/ui/switch";
import { type ApiSession, createInvitationRequest, type InvitationItem, type JoinRequest, listInvitationsRequest, listJoinRequestsRequest, listUsersRequest, reviewJoinRequestRequest, type UserItem } from "@/lib/api";
import { useNamaPerangkat } from "@/lib/perangkat";
import { permissionsFor, type PeranAktif } from "@/lib/rbac";

interface PolicyProps {
  role: PeranAktif;
  session?: ApiSession | null;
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

export function Policy({ role, session = null }: PolicyProps) {
  const namaPerangkat = useNamaPerangkat();
  const izin = permissionsFor(role);
  const editable = izin.canEditPolicy;
  const [anggota, setAnggota] = useState<UserItem[]>([]);
  const [joinRequests, setJoinRequests] = useState<JoinRequest[]>([]);
  const [undangan, setUndangan] = useState<InvitationItem[]>([]);
  const [galat, setGalat] = useState<string | null>(null);

  useEffect(() => {
    if (!session) {
      setAnggota([]);
      setJoinRequests([]);
      setUndangan([]);
      return;
    }
    let batal = false;
    Promise.all([listUsersRequest(), listJoinRequestsRequest(), listInvitationsRequest()])
      .then(([users, requests, invites]) => {
        if (batal) return;
        setAnggota(users);
        setJoinRequests(requests ?? []);
        setUndangan(invites ?? []);
        setGalat(null);
      })
      .catch(() => {
        if (!batal) {
          setGalat("Gagal memuat data hak akses dari server.");
        }
      });
    return () => {
      batal = true;
    };
  }, [session]);

  const owner =
    anggota.find((u) => u.role === "owner") ??
    (session
      ? {
          id: session.user.id,
          name: session.user.name,
          email: session.user.email,
          role: "owner",
          is_active: true,
        }
      : null);
  const staf = anggota.filter((u) => u.role !== "owner");
  const emailTerdaftar = new Set(anggota.map((u) => u.email.toLowerCase()));
  const undanganMenunggu = undangan.filter((u) => !emailTerdaftar.has(u.email.toLowerCase()) && new Date(u.expires_at).getTime() > Date.now());
  const namaUsaha = session?.store?.name ?? "Warung Bakso Berkah";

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

  const tinjauJoinRequest = async (id: string, decision: "approve" | "reject") => {
    setGalatJoin(null);
    setMemprosesJoin(id);
    try {
      await reviewJoinRequestRequest(id, decision);
      setJoinRequests((prev) => prev.filter((item) => item.id !== id));
      if (decision === "approve") {
        try {
          setAnggota(await listUsersRequest());
        } catch {
          // daftar anggota akan diperbarui saat halaman dimuat ulang
        }
      }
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

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-5 sm:py-5">
          <div className="flex min-w-0 flex-col gap-1">
            <span className="font-label text-xs text-muted-foreground">Workspace Identity</span>
            <h1 className="wrap-break-word font-title text-fluid-page font-semibold tracking-tight text-foreground">{namaUsaha}</h1>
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
          <span className="font-label text-xs text-muted-foreground">2 agen aktif • 5 aturan otonomi</span>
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
        {!bisaUndang ? <p className="border-b bg-amber-50 px-4 py-2.5 font-sans text-xs text-amber-800 sm:px-5 dark:bg-amber-950/40 dark:text-amber-300">Hanya Owner yang sudah login yang dapat menambah staf baru.</p> : null}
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
        {linkTerakhir ? <p className="border-b bg-muted/40 px-4 py-2.5 font-label text-xs break-all text-muted-foreground sm:px-5">Tautan undangan: {linkTerakhir}</p> : null}
        <div className="overflow-x-auto">
          <table className="w-full min-w-160 text-left">
            <thead>
              <tr className="border-b font-label text-xs text-muted-foreground">
                <th className="px-5 py-2 font-normal">Nama</th>
                <th className="px-5 py-2 font-normal">Email</th>
                <th className="px-5 py-2 font-normal">Kedudukan</th>
                <th className="px-5 py-2 font-normal">Status</th>
                <th className="px-5 py-2 font-normal">Akses</th>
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
                </tr>
              ) : null}

              {formStafTerbuka ? (
                <tr className="border-b">
                  <td className="px-5 py-3" colSpan={5}>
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
                    <tr className="border-b font-sans text-sm text-foreground last:border-0" key={item.id}>
                      <td className="px-5 py-2.5">{item.name}</td>
                      <td className="px-5 py-2.5 font-label text-xs text-muted-foreground">{item.email}</td>
                      <td className="px-5 py-2.5">
                        <span className="inline-flex items-center rounded-sm border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-label text-xs text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300">Staf</span>
                      </td>
                      <td className={item.is_active ? "px-5 py-2.5 font-label text-xs text-emerald-700 dark:text-emerald-300" : "px-5 py-2.5 font-label text-xs text-muted-foreground"}>{item.is_active ? "Aktif" : "Nonaktif"}</td>
                      <td className="px-5 py-2.5 text-muted-foreground">Operasional harian &amp; tugas agen, tanpa kelola pengguna/aturan</td>
                    </tr>
                  ))}
              {session && staf.length === 0 ? (
                <tr>
                  <td className="px-5 py-4 font-sans text-sm text-muted-foreground" colSpan={5}>
                    Belum ada staf yang terdaftar.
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
                    <ButtonSecondary disabled={!bisaUndang || memprosesJoin !== null} onClick={() => void tinjauJoinRequest(item.id, "reject")} type="button">
                      Tolak
                    </ButtonSecondary>
                    <ButtonPrimary disabled={!bisaUndang || memprosesJoin !== null} onClick={() => void tinjauJoinRequest(item.id, "approve")} type="button">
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
            <ButtonSecondary disabled={!editable} type="button">
              Ubah PIN Owner
            </ButtonSecondary>
            <ButtonDanger disabled={!editable} type="button">
              Putuskan Desktop
            </ButtonDanger>
          </div>
        </div>
      </Card>
    </div>
  );
}
