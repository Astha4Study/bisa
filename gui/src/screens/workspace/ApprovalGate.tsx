import { ChevronRightIcon, HandIcon, LockIcon, ShieldCheckIcon, TimerIcon, XIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import approvalIllustration from "@/assets/illustration/approval-illustration.png";
import { ButtonDanger, ButtonPrimary, ButtonSecondary } from "@/components/pixel-button";
import { Badge, Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { validateGateDecision } from "@/lib/gate";
import { permissionsFor, type PeranAktif } from "@/lib/rbac";
import { cn } from "@/lib/utils";

// 'PIN' = kartu sudah disetujui di antrean dan menunggu PIN Owner.
type StatusTiket = "Menunggu" | "PIN" | "Setujui" | "Tolak";

interface Tiket {
  id: string;
  agent: string;
  waktu: string;
  pemicu: string;
  title: string;
  primary: { label: string; value: string };
  secondary: { label: string; value: string };
  penalaran: string;
  status: StatusTiket;
}

// shortcut: tiket masih data lokal; ganti ke GET /approvals saat endpoint backend tersedia.
const tiketAwal: Tiket[] = [
  {
    id: "tkt-892",
    agent: "POS & Audit Agent",
    waktu: "16:15 WIB",
    pemicu: "Pemicu Gate: Diskon Manual > 20%",
    title: "Anomali diskon manual 85% pada struk #TRX-892",
    primary: { label: "Dampak Finansial", value: "Selisih Rp 127.500" },
    secondary: { label: "Sumber Shift", value: "Kasir: Rina (Malam)" },
    penalaran: "Diskon 85% melampaui ambang 20% per struk. Struk ditahan sebelum diposting ke pembukuan.",
    status: "Menunggu",
  },
  {
    id: "tkt-po",
    agent: "Inventory Agent",
    waktu: "14:20 WIB",
    pemicu: "Pemicu Gate: Nilai PO > Rp 500.000",
    title: "Ajukan draf PO restock daging sapi (+20 kg) ke Pemasok",
    primary: { label: "Estimasi Nilai PO", value: "Rp 2.400.000" },
    secondary: { label: "Status Gudang", value: "Sisa 3 kg (+20 kg)" },
    penalaran: "Stok daging sapi di bawah titik pesan ulang. Draf PO 20 kg disusun, menunggu PIN Owner.",
    status: "Menunggu",
  },
];

// Batas waktu sesi PIN mengikuti best practice step-up auth: 5 menit.
const PIN_MASA_BERLAKU = 5 * 60;

const labelStatus: Record<StatusTiket, string> = {
  Menunggu: "Ditahan",
  PIN: "Menunggu PIN",
  Setujui: "Disetujui",
  Tolak: "Ditolak",
};

function formatSisa(detik: number) {
  const menit = Math.floor(detik / 60);
  const sisa = detik % 60;
  return `${menit}:${String(sisa).padStart(2, "0")}`;
}

function toneHeader(status: StatusTiket) {
  switch (status) {
    case "Setujui":
      return "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200";
    case "Tolak":
      return "bg-red-50 text-red-800 dark:bg-red-950/40 dark:text-red-200";
    case "PIN":
      return "bg-blue-50 text-blue-800 dark:bg-blue-950/40 dark:text-blue-200";
    default:
      return "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200";
  }
}

function badgeTone(status: StatusTiket) {
  switch (status) {
    case "Setujui":
      return "emerald" as const;
    case "Tolak":
      return "red" as const;
    case "PIN":
      return "blue" as const;
    default:
      return "amber" as const;
  }
}

export function ApprovalGate({ role }: { role: PeranAktif }) {
  const izin = permissionsFor(role);
  const [tiket, setTiket] = useState<Tiket[]>(tiketAwal);
  const [langkah, setLangkah] = useState<"antrean" | "pin">("antrean");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [sisaDetik, setSisaDetik] = useState(PIN_MASA_BERLAKU);

  const menunggu = useMemo(() => tiket.filter((t) => t.status === "Menunggu"), [tiket]);
  const menungguPin = useMemo(() => tiket.filter((t) => t.status === "PIN"), [tiket]);
  const riwayat = useMemo(() => tiket.filter((t) => t.status === "Setujui" || t.status === "Tolak"), [tiket]);

  // Hitung mundur hanya berjalan selama ada kartu di langkah PIN.
  useEffect(() => {
    if (langkah !== "pin" || menungguPin.length === 0) {
      setSisaDetik(PIN_MASA_BERLAKU);
      return;
    }
    const timer = setInterval(() => setSisaDetik((sisa) => (sisa > 0 ? sisa - 1 : 0)), 1000);
    return () => clearInterval(timer);
  }, [langkah, menungguPin.length]);

  // Sesi PIN kedaluwarsa: semua kartu kembali ke antrean.
  useEffect(() => {
    if (langkah !== "pin" || menungguPin.length === 0 || sisaDetik > 0) return;
    setTiket((prev) => prev.map((t) => (t.status === "PIN" ? { ...t, status: "Menunggu" } : t)));
    setPin("");
    setLangkah("antrean");
    setError("Sesi PIN kedaluwarsa. Kartu dikembalikan ke antrean.");
  }, [langkah, menungguPin.length, sisaDetik]);

  // Antrean Approval Gate kosong: otomatis pindah ke keputusan PIN Owner.
  useEffect(() => {
    if (langkah === "antrean" && menunggu.length === 0 && menungguPin.length > 0) {
      setLangkah("pin");
    }
  }, [langkah, menunggu.length, menungguPin.length]);

  // Setujui satu kartu: pindah ke langkah PIN, lompat otomatis bila antrean habis.
  function setujui(id: string) {
    if (!izin.canApproveGate) {
      setError("Hanya Owner yang dapat mengambil keputusan");
      return;
    }
    const next = tiket.map((t) => (t.id === id ? { ...t, status: "PIN" as const } : t));
    setTiket(next);
    setError("");
    if (!next.some((t) => t.status === "Menunggu")) setLangkah("pin");
  }

  function setujuiSemua() {
    if (!izin.canApproveGate) {
      setError("Hanya Owner yang dapat mengambil keputusan");
      return;
    }
    setTiket((prev) => prev.map((t) => (t.status === "Menunggu" ? { ...t, status: "PIN" as const } : t)));
    setError("");
    setLangkah("pin");
  }

  // Batal per kartu di langkah PIN: kembali ke antrean.
  function batalkan(id: string) {
    const next = tiket.map((t) => (t.id === id ? { ...t, status: "Menunggu" as const } : t));
    setTiket(next);
    setError("");
    if (!next.some((t) => t.status === "PIN")) setLangkah("antrean");
  }

  function batalkanSemua() {
    setTiket((prev) => prev.map((t) => (t.status === "PIN" ? { ...t, status: "Menunggu" as const } : t)));
    setPin("");
    setError("");
    setLangkah("antrean");
  }

  function tolak(id: string) {
    if (!izin.canApproveGate) {
      setError("Hanya Owner yang dapat mengambil keputusan");
      return;
    }
    setTiket((prev) => prev.map((t) => (t.id === id ? { ...t, status: "Tolak" as const } : t)));
    setError("");
  }

  function konfirmasi() {
    const hasil = validateGateDecision(role, pin, "Setujui");
    if (!hasil.ok) {
      setError(hasil.error);
      return;
    }
    setTiket((prev) => prev.map((t) => (t.status === "PIN" ? { ...t, status: "Setujui" as const } : t)));
    setPin("");
    setError("");
    setLangkah("antrean");
  }

  const langkahList = [
    {
      label: "1. Ditahan di Approval Gate",
      icon: HandIcon,
      aktif: langkah === "antrean",
      kosong: menunggu.length === 0,
      onClick: () => setLangkah("antrean"),
    },
    {
      label: "2. Keputusan PIN Owner",
      icon: ShieldCheckIcon,
      aktif: langkah === "pin",
      kosong: menungguPin.length === 0,
      onClick: () => setLangkah("pin"),
    },
  ];

  function kartu(t: Tiket, mode: "antrean" | "pin") {
    return (
      <article className="flex flex-col justify-between overflow-hidden rounded-md border bg-card" key={t.id}>
        <div>
          <div className={cn("flex items-center justify-between gap-2 border-b px-4 py-2", toneHeader(t.status))}>
            <span className="inline-flex items-center gap-1.5">
              <TimerIcon className="size-3.5" />
              <span className="font-label text-xs">{t.agent}</span>
            </span>
            <span className="font-label text-xs tabular-nums">{t.waktu}</span>
          </div>

          <div className="flex flex-col gap-3 p-4">
            <div className="flex flex-col gap-1">
              <span className="font-label text-xs text-amber-700 dark:text-amber-400">{t.pemicu}</span>
              <h3 className="font-title text-sm font-semibold tracking-tight text-foreground">{t.title}</h3>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-sm border bg-muted/40 p-3">
              <div className="flex flex-col gap-0.5">
                <span className="font-label text-xs text-muted-foreground">{t.primary.label}</span>
                <span className="font-sans text-sm font-medium text-foreground tabular-nums">{t.primary.value}</span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="font-label text-xs text-muted-foreground">{t.secondary.label}</span>
                <span className="font-sans text-sm text-foreground">{t.secondary.value}</span>
              </div>
            </div>

            <div className="rounded-sm border bg-muted/40 px-3 py-2">
              <span className="font-label text-xs text-muted-foreground">Jejak Penalaran</span>
              <p className="font-mono text-xs text-foreground">{t.penalaran}</p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t bg-muted/20 px-4 py-3">
          <Badge tone={badgeTone(t.status)}>{labelStatus[t.status]}</Badge>
          <div className="flex flex-wrap items-center gap-2">
            {mode === "antrean" ? (
              <>
                <ButtonSecondary disabled={!izin.canApproveGate} onClick={() => tolak(t.id)}>
                  <XIcon className="size-4" />
                  Tolak
                </ButtonSecondary>
                <ButtonPrimary disabled={!izin.canApproveGate} onClick={() => setujui(t.id)}>
                  <ShieldCheckIcon className="size-4" />
                  Setujui
                </ButtonPrimary>
              </>
            ) : (
              <ButtonDanger onClick={() => batalkan(t.id)}>
                <XIcon className="size-4" />
                Batalkan
              </ButtonDanger>
            )}
          </div>
        </div>
      </article>
    );
  }

  return (
    <Card>
      <div className="flex flex-col justify-between gap-4 border-b bg-muted/40 px-4 py-4 sm:px-5 sm:py-5 lg:flex-row lg:items-center">
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <div className="flex h-12 w-20 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted/40 sm:h-14 sm:w-24">
            <img alt="Ilustrasi pixel Owner memvalidasi Approval Gate" className="pixelated size-full object-contain" src={approvalIllustration} />
          </div>
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-title text-base font-semibold tracking-tight text-foreground">Gerbang Otorisasi PIN Owner</h2>
              <Badge tone="emerald">
                <LockIcon className="size-3" />
                Gate Aktif
              </Badge>
            </div>
            <p className="max-w-xl font-sans text-sm text-muted-foreground">Agen AI berhenti otomatis di gerbang ini saat aksi menyentuh ambang batas finansial atau komunikasi massal.</p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-3 lg:flex-nowrap">
          <Badge tone="amber">{menunggu.length + menungguPin.length} Tertunda</Badge>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5 sm:gap-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {langkahList.map((step, index) => (
            <div className="flex items-center gap-2 sm:gap-3" key={step.label}>
              {index > 0 ? <ChevronRightIcon className="size-3.5 shrink-0 text-muted-foreground" /> : null}
              <button className={step.aktif ? "inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-0.5 text-amber-700 dark:bg-amber-900 dark:text-amber-200" : "inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"} disabled={step.kosong} onClick={step.onClick} type="button">
                <step.icon className="size-3.5 shrink-0" />
                <span className="font-label text-xs">{step.label}</span>
              </button>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {langkah === "antrean" && menunggu.length > 0 ? (
            <ButtonSecondary disabled={!izin.canApproveGate} onClick={setujuiSemua}>
              <ShieldCheckIcon className="size-4" />
              Setujui Semua
            </ButtonSecondary>
          ) : null}
          {langkah === "pin" && menungguPin.length > 0 ? (
            <ButtonDanger onClick={batalkanSemua}>
              <XIcon className="size-4" />
              Batalkan Semua
            </ButtonDanger>
          ) : null}
        </div>
      </div>

      {!izin.canApproveGate ? <p className="border-b bg-amber-50 px-4 py-3 font-sans text-sm text-amber-800 sm:px-5 dark:bg-amber-950/40 dark:text-amber-300">Hanya Owner yang dapat mengambil keputusan. Keputusan Staff diteruskan ke antrean persetujuan Owner.</p> : null}
      {error ? <p className="border-b bg-red-50 px-4 py-3 font-sans text-sm text-red-700 sm:px-5 dark:bg-red-950/40 dark:text-red-300">{error}</p> : null}

      {langkah === "antrean" ? (
        <div className="grid grid-cols-1 gap-4 p-4 sm:p-5 md:grid-cols-2">{menunggu.map((t) => kartu(t, "antrean"))}</div>
      ) : (
        <div className="flex flex-col">
          <div className="grid grid-cols-1 gap-4 p-4 sm:p-5 md:grid-cols-2">{menungguPin.map((t) => kartu(t, "pin"))}</div>
          <div className="flex flex-wrap items-end justify-between gap-3 border-t bg-muted/40 px-4 py-4 sm:px-5">
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="font-title text-sm font-semibold text-foreground">{menungguPin.length} tiket menunggu PIN</span>
              <span className="font-label text-xs tabular-nums text-muted-foreground">Berlaku {formatSisa(sisaDetik)}</span>
            </div>
            <div className="flex flex-wrap items-end gap-2">
              <label className="flex flex-col gap-1">
                <span className="font-label text-xs text-muted-foreground">PIN Owner</span>
                <Input className="h-9 w-28 sm:w-32" disabled={!izin.canApproveGate} inputMode="numeric" maxLength={4} onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="4 digit" value={pin} />
              </label>
              <ButtonPrimary disabled={!izin.canApproveGate} onClick={konfirmasi}>
                <ShieldCheckIcon className="size-4" />
                Konfirmasi Keputusan
              </ButtonPrimary>
            </div>
          </div>
        </div>
      )}

      {langkah === "antrean" && menunggu.length === 0 ? <p className="border-t bg-muted/40 px-4 py-3 font-sans text-sm text-muted-foreground sm:px-5">{menungguPin.length > 0 ? "Antrean habis. Lanjut ke keputusan PIN Owner." : "Tidak ada tiket tertunda."}</p> : null}

      {riwayat.length > 0 ? (
        <div className="flex flex-col gap-2 border-t px-4 py-4 sm:px-5">
          <span className="font-label text-xs text-muted-foreground">Riwayat keputusan</span>
          <ul className="flex flex-col divide-y rounded-md border">
            {riwayat.map((t) => (
              <li className="flex flex-wrap items-center justify-between gap-2 px-3 py-2" key={t.id}>
                <span className="font-sans text-sm text-foreground">{t.title}</span>
                <Badge tone={badgeTone(t.status)}>{labelStatus[t.status]}</Badge>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </Card>
  );
}
