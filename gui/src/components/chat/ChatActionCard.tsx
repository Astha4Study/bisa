import {
  BarChart3Icon,
  CircleCheckIcon,
  ClockIcon,
  PackageIcon,
  ShieldAlertIcon,
  ShieldCheckIcon,
  TriangleAlertIcon,
  XIcon,
} from "lucide-react";
import { useState } from "react";
import { Markdown } from "@/components/Markdown";
import { ButtonPrimary, ButtonSecondary } from "@/components/pixel-button";
import { cn } from "@/lib/utils";
import type { Turn } from "./types";

type JenisAksi = {
  judul: string;
  ikon: typeof ShieldCheckIcon;
  warnaIkon: string;
  labelSetuju: string;
};

function tentukanAksi(turn: Turn): JenisAksi {
  const teks = `${turn.userText} ${turn.reply} ${turn.actionLabel ?? ""}`.toLowerCase();
  if (/\b(po|purchase order|pemasok|supplier|restock|pengadaan)\b/.test(teks)) {
    return {
      judul: "Persetujuan Buat PO Pemasok",
      ikon: PackageIcon,
      warnaIkon: "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300",
      labelSetuju: "Setujui PO",
    };
  }
  if (/diskon|anomali/.test(teks)) {
    return {
      judul: "Verifikasi Anomali Diskon",
      ikon: TriangleAlertIcon,
      warnaIkon: "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300",
      labelSetuju: "Kunci & Audit",
    };
  }
  if (/audit/.test(teks)) {
    return {
      judul: "Audit Transaksi Kasir",
      ikon: ShieldAlertIcon,
      warnaIkon: "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300",
      labelSetuju: "Setujui Audit",
    };
  }
  if (/laporan|rekap|ringkas|omzet/.test(teks)) {
    return {
      judul: "Simpan Laporan Harian",
      ikon: BarChart3Icon,
      warnaIkon: "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300",
      labelSetuju: "Simpan Ringkasan",
    };
  }
  return {
    judul: turn.actionLabel && turn.actionLabel !== "Dikonfirmasi" ? turn.actionLabel : "Persetujuan Aksi Agen",
    ikon: ShieldCheckIcon,
    warnaIkon: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
    labelSetuju: turn.actionLabel || "Setujui Draf Aksi",
  };
}

function ringkasTeks(teks: string, max = 120) {
  const bersih = teks.replace(/[#>*_`~|]/g, " ").replace(/\s+/g, " ").trim();
  if (bersih.length <= max) return bersih;
  return `${bersih.slice(0, max - 1).trimEnd()}…`;
}

export function ChatActionCard({
  turn,
  onSetuju,
}: {
  turn: Turn;
  onSetuju: (id: number) => void;
}) {
  const [status, setStatus] = useState<"menunggu" | "ditunda" | "ditolak">("menunggu");
  const aksi = tentukanAksi(turn);
  const Ikon = aksi.ikon;
  const terkonfirmasi = turn.actionLabel === "Dikonfirmasi" || Boolean(turn.actionLabel?.toLowerCase().includes("disetujui"));
  const draftAksi = [...turn.steps]
    .reverse()
    .find((s) => s.tool === "susun_aksi" && s.status === "selesai" && s.hasil?.trim())?.hasil?.trim();
  const subjudul = ringkasTeks(draftAksi || turn.reply || turn.userText);

  const pillStatus = terkonfirmasi
    ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200"
    : status === "ditolak"
      ? "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-200"
      : status === "ditunda"
        ? "bg-muted text-muted-foreground"
        : "bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-200";

  const labelStatus = terkonfirmasi
    ? "Disetujui Owner"
    : status === "ditolak"
      ? "Ditolak"
      : status === "ditunda"
        ? "Ditunda di Approval Gate"
        : "Menunggu Persetujuan";

  return (
    <div className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/40 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-lg", aksi.warnaIkon)}>
            <Ikon className="size-4" />
          </span>
          <div className="flex min-w-0 flex-col">
            <span className="font-sans text-sm font-medium text-foreground">{aksi.judul}</span>
            <span className="truncate font-label text-xs text-muted-foreground tabular-nums" title={subjudul}>
              {subjudul}
            </span>
          </div>
        </div>
        <span className={cn("inline-flex shrink-0 items-center rounded-full px-2.5 py-1 font-label text-xs", pillStatus)}>
          {labelStatus}
        </span>
      </div>

      <div className="flex flex-col gap-3 p-4">
        <div className="flex min-w-0 flex-col gap-1.5 rounded-lg border border-border bg-muted/30 p-3.5">
          <span className="font-label text-xs text-muted-foreground">
            {draftAksi ? "Draf aksi dari agen" : "Permintaan"}
          </span>
          {draftAksi ? (
            <div className="max-h-64 overflow-y-auto pr-1 font-sans text-sm leading-relaxed text-foreground">
              <Markdown text={draftAksi} />
            </div>
          ) : (
            <p className="text-pretty font-sans text-sm leading-relaxed text-foreground">
              {ringkasTeks(turn.userText, 220)}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 font-label text-xs text-muted-foreground">
            <ShieldCheckIcon className="size-3.5 shrink-0" />
            Otomatis tercatat di Audit Log
          </span>

          {terkonfirmasi ? (
            <span className="font-label text-xs text-emerald-700 dark:text-emerald-300">Draf disetujui Owner</span>
          ) : status === "menunggu" ? (
            <div className="flex flex-wrap items-center gap-2">
              <ButtonSecondary
                className="h-8 gap-1.5 px-3 py-1 text-xs"
                onClick={() => setStatus("ditunda")}
                type="button"
              >
                <ClockIcon className="size-3.5" />
                Nanti (Approval Gate)
              </ButtonSecondary>
              <ButtonSecondary
                className="h-8 gap-1.5 px-3 py-1 text-xs"
                onClick={() => setStatus("ditolak")}
                type="button"
              >
                <XIcon className="size-3.5" />
                Tolak
              </ButtonSecondary>
              <ButtonPrimary
                className="h-8 gap-1.5 px-3.5 py-1 text-xs"
                onClick={() => onSetuju(turn.id)}
                type="button"
              >
                <CircleCheckIcon className="size-3.5" />
                {aksi.labelSetuju}
              </ButtonPrimary>
            </div>
          ) : null}
        </div>

        {status === "ditunda" && !terkonfirmasi ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
            <p className="text-pretty font-sans text-xs leading-relaxed text-muted-foreground">
              Draf ditahan dan masuk antrean Approval Gate.
            </p>
            <ButtonSecondary
              className="h-8 gap-1.5 px-3 py-1 text-xs"
              onClick={() => setStatus("menunggu")}
              type="button"
            >
              Lanjutkan Tinjau
            </ButtonSecondary>
          </div>
        ) : null}

        {status === "ditolak" && !terkonfirmasi ? (
          <p className="border-t border-border pt-3 text-pretty font-sans text-xs leading-relaxed text-muted-foreground">
            Draf ditolak. Tidak ada aksi yang dijalankan.
          </p>
        ) : null}
      </div>
    </div>
  );
}
