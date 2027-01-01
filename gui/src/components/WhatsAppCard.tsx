import {
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  Edit3Icon,
  MessageCircleIcon,
  SendIcon,
  ShieldCheckIcon,
  XIcon,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";

export interface WhatsAppRow {
  nama: string;
  nomor: string;
  nomor_display?: string;
  referensi?: string;
  pesan: string;
  url?: string;
}

export interface WhatsAppPayload {
  status: string;
  message?: string;
  file?: string;
  total?: number;
  total_amount?: number;
  matched?: number;
  shown?: number;
  truncated?: boolean;
  missing_number?: number;
  rows?: WhatsAppRow[];
}

type StatusKartu = "menunggu" | "ditunda" | "ditolak" | "disetujui";

function buatUrlWhatsApp(nomor: string, pesan: string) {
  const digits = nomor.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(pesan)}`;
}

function tampilkanNomor(row: WhatsAppRow) {
  if (row.nomor_display) return row.nomor_display;
  const digits = row.nomor.replace(/\D/g, "");
  if (!digits) return "-";
  return `+${digits}`;
}

function formatRupiah(nilai?: number) {
  if (!nilai) return "";
  const bulat = Math.round(nilai);
  return `Rp ${String(bulat).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}

function labelReferensi(ref?: string) {
  if (!ref) return "";
  return ref.startsWith("#") ? ref : `#${ref}`;
}

const pillAmber =
  "inline-flex shrink-0 items-center rounded-full bg-amber-50 px-2.5 py-1 font-label text-xs text-amber-800 dark:bg-amber-950/50 dark:text-amber-200";
const pillEmerald =
  "inline-flex shrink-0 items-center rounded-full bg-emerald-50 px-2.5 py-1 font-label text-xs text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200";
const pillMuted =
  "inline-flex shrink-0 items-center rounded-full bg-muted px-2.5 py-1 font-label text-xs text-muted-foreground";
const pillRed =
  "inline-flex shrink-0 items-center rounded-full bg-red-50 px-2.5 py-1 font-label text-xs text-red-800 dark:bg-red-950/50 dark:text-red-200";

const tombolSekunder =
  "inline-flex shrink-0 items-center justify-center gap-1.5 rounded border-2 border-foreground bg-card px-3.5 py-1.5 font-label text-xs font-medium text-foreground shadow-[2px_2px_0_#0f172a] transition-transform hover:translate-x-px hover:translate-y-px dark:shadow-[2px_2px_0_#93c5fd]";
const tombolUtama =
  "inline-flex shrink-0 items-center justify-center gap-1.5 rounded border-2 border-foreground bg-blue-600 px-3.5 py-1.5 font-label text-xs font-medium text-white shadow-[2px_2px_0_#0f172a] transition-transform hover:translate-x-px hover:translate-y-px dark:shadow-[2px_2px_0_#93c5fd]";
const tombolKirimKecil =
  "inline-flex shrink-0 items-center justify-center gap-1 rounded border border-blue-600 bg-blue-600 px-2.5 py-1 font-label text-[11px] font-medium text-white transition-opacity hover:opacity-95";

export function WhatsAppCard({ data }: { data: WhatsAppPayload }) {
  const rows = useMemo(() => (data.rows ?? []).slice(0, 10), [data.rows]);
  const [drafts, setDrafts] = useState(() =>
    rows.map((row) => ({ ...row, pesan: row.pesan ?? "" })),
  );
  const [status, setStatus] = useState<StatusKartu>("menunggu");
  const [terkirim, setTerkirim] = useState<boolean[]>(() => rows.map(() => false));
  const [activeIndex, setActiveIndex] = useState(0);
  const [editIndex, setEditIndex] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState("");

  useEffect(() => {
    setDrafts(rows.map((row) => ({ ...row, pesan: row.pesan ?? "" })));
    setTerkirim(rows.map(() => false));
    setStatus("menunggu");
    setActiveIndex(0);
    setEditIndex(null);
  }, [rows]);

  const tanpaNomor = data.status === "no_number";
  const tanpaData = data.status === "no_rows";
  const kosong = tanpaNomor || tanpaData || drafts.length === 0;
  const jumlahPenerima = Math.max(data.total ?? 0, drafts.length);
  const totalRupiah = formatRupiah(data.total_amount);

  if (kosong) {
    const judul = tanpaNomor ? "Nomor WhatsApp tidak ditemukan" : "Data penerima tidak ditemukan";
    const pesan =
      data.message ||
      (tanpaNomor
        ? "Tidak ada nomor WhatsApp yang valid di data. Pastikan kolom nomor berisi nomor aktif seperti 0812xxxx atau +62812xxxx."
        : "Tidak ada baris data yang bisa dijadikan penerima WhatsApp.");
    return (
      <div className="flex min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-card shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/40 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300">
              <MessageCircleIcon className="size-4" />
            </span>
            <div className="flex min-w-0 flex-col">
              <span className="font-sans text-sm font-medium text-foreground">{judul}</span>
              <span className="truncate font-label text-xs text-muted-foreground">
                {data.file ? data.file : "Sumber data lokal"}
              </span>
            </div>
          </div>
          <span className={pillAmber}>{tanpaNomor ? "Tanpa nomor WhatsApp" : "Tidak ada data"}</span>
        </div>
        <div className="flex flex-col gap-1.5 p-4">
          <p className="text-pretty font-sans text-sm leading-6 text-foreground">{pesan}</p>
          <p className="text-pretty font-sans text-xs leading-relaxed text-muted-foreground">
            Periksa kembali file data pelanggan: pastikan ada kolom nomor WA/HP yang berisi nomor aktif, lalu minta ulang
            draf WhatsApp.
          </p>
        </div>
      </div>
    );
  }

  const jumlahTerkirim = terkirim.filter(Boolean).length;
  const semuaTerkirim = drafts.length > 0 && jumlahTerkirim === drafts.length;

  function mulaiEdit(index: number) {
    setEditIndex(index);
    setEditDraft(drafts[index].pesan);
  }

  function simpanDraf(index: number) {
    const pesan = editDraft.trim();
    if (!pesan) return;
    setDrafts((prev) =>
      prev.map((row, i) => (i === index ? { ...row, pesan } : row)),
    );
    setEditIndex(null);
  }

  function tandaiTerkirim(index: number) {
    setTerkirim((prev) => prev.map((v, i) => (i === index ? true : v)));
    setEditIndex(null);
  }

  function setujuiDanKirim(index: number) {
    setStatus("disetujui");
    tandaiTerkirim(index);
  }

  function renderEdit(index: number) {
    return (
      <div className="flex min-w-0 flex-col gap-2">
        <label className="sr-only" htmlFor={`wa-draft-${index}`}>
          Edit pesan WhatsApp untuk {drafts[index].nama}
        </label>
        <textarea
          className="w-full min-w-0 rounded-md border border-border bg-card p-2.5 font-sans text-sm text-foreground focus:border-blue-600 focus:ring-1 focus:ring-blue-600 focus:outline-none"
          id={`wa-draft-${index}`}
          onChange={(e) => setEditDraft(e.target.value)}
          rows={3}
          value={editDraft}
        />
        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            className="inline-flex items-center gap-1 rounded border border-border bg-card px-2.5 py-1.5 font-label text-xs text-muted-foreground transition-colors hover:text-foreground"
            onClick={() => setEditIndex(null)}
            type="button"
          >
            <XIcon className="size-3.5" />
            Batal
          </button>
          <button
            className="inline-flex items-center gap-1 rounded bg-blue-600 px-3 py-1.5 font-label text-xs text-white transition-opacity hover:opacity-95"
            onClick={() => simpanDraf(index)}
            type="button"
          >
            Simpan Draf
          </button>
        </div>
      </div>
    );
  }

  function badgeStatus() {
    switch (status) {
      case "ditunda":
        return <span className={pillMuted}>Ditunda di Approval Gate</span>;
      case "ditolak":
        return <span className={pillRed}>Ditolak</span>;
      case "disetujui":
        return <span className={pillEmerald}>Disetujui</span>;
      default:
        return <span className={pillAmber}>Menunggu Persetujuan</span>;
    }
  }

  const aktif = drafts[activeIndex] ?? drafts[0];
  const refAktif = labelReferensi(aktif.referensi);
  const urlAktif = buatUrlWhatsApp(aktif.nomor, aktif.pesan);

  return (
    <div className="flex min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-card shadow-sm">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/40 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">
            <MessageCircleIcon className="size-4" />
          </span>
          <div className="flex min-w-0 flex-col">
            <span className="font-sans text-sm font-medium text-foreground">Persetujuan Kirim WhatsApp</span>
            <span className="truncate font-label text-xs text-muted-foreground tabular-nums">
              {jumlahPenerima} Pelanggan{totalRupiah ? ` • Total ${totalRupiah}` : ""}
            </span>
          </div>
        </div>
        {badgeStatus()}
      </div>

      <div className="flex min-w-0 flex-col gap-3 p-4">
        <div className="flex min-w-0 flex-col gap-3 rounded-md border border-border bg-muted/30 p-3 sm:p-3.5">
          <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
            <p className="min-w-0 text-pretty font-sans text-xs leading-relaxed text-muted-foreground">
              <span>Contoh ke:</span> <strong className="font-medium text-foreground">{aktif.nama}</strong>{" "}
              <span className="tabular-nums">({tampilkanNomor(aktif)})</span>
              {refAktif ? <span className="font-label"> • {refAktif}</span> : null}
            </p>
            <div className="flex shrink-0 items-center gap-1">
              {drafts.length > 1 ? (
                <>
                  <button
                    aria-label="Penerima sebelumnya"
                    className="inline-flex size-6 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40"
                    disabled={activeIndex <= 0}
                    onClick={() => {
                      setEditIndex(null);
                      setActiveIndex((i) => Math.max(0, i - 1));
                    }}
                    type="button"
                  >
                    <ChevronLeftIcon className="size-3.5" />
                  </button>
                  <span className="font-label text-[11px] tabular-nums text-muted-foreground">
                    {activeIndex + 1}/{drafts.length}
                  </span>
                  <button
                    aria-label="Penerima berikutnya"
                    className="inline-flex size-6 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40"
                    disabled={activeIndex >= drafts.length - 1}
                    onClick={() => {
                      setEditIndex(null);
                      setActiveIndex((i) => Math.min(drafts.length - 1, i + 1));
                    }}
                    type="button"
                  >
                    <ChevronRightIcon className="size-3.5" />
                  </button>
                </>
              ) : null}
              {status === "menunggu" && editIndex !== activeIndex ? (
                <button
                  className="inline-flex items-center gap-1 rounded px-2 py-1 font-label text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  onClick={() => mulaiEdit(activeIndex)}
                  type="button"
                >
                  <Edit3Icon className="size-3.5" />
                  Edit
                </button>
              ) : null}
            </div>
          </div>

          {editIndex === activeIndex ? (
            renderEdit(activeIndex)
          ) : (
            <p
              className="whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-foreground"
              data-wa-message
            >
              “{aktif.pesan}”
            </p>
          )}

          <div className="flex min-w-0 flex-wrap items-center gap-1.5 border-t border-border pt-2.5">
            <ShieldCheckIcon className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="font-label text-xs text-muted-foreground">Otomatis tercatat di Audit Log</span>
          </div>
        </div>

        <div
          className="max-h-64 min-w-0 divide-y divide-border overflow-y-auto rounded-md border border-border bg-card"
          data-wa-list
        >
          {drafts.map((row, index) => {
            const sudah = terkirim[index];
            const url = buatUrlWhatsApp(row.nomor, row.pesan);
            return (
              <div
                className={cn(
                  "flex min-w-0 flex-wrap items-center justify-between gap-2 px-3 py-2 transition-colors",
                  index === activeIndex && "bg-blue-50/50 dark:bg-blue-950/20",
                  sudah && "bg-emerald-50/60 dark:bg-emerald-950/20",
                )}
                data-terkirim={sudah ? "true" : "false"}
                key={`${row.nomor}-${index}`}
              >
                <button
                  aria-pressed={index === activeIndex}
                  className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  onClick={() => {
                    setEditIndex(null);
                    setActiveIndex(index);
                  }}
                  type="button"
                >
                  <span className="truncate font-sans text-xs font-medium text-foreground">{row.nama}</span>
                  <span className="truncate font-label text-[11px] text-muted-foreground tabular-nums">
                    {tampilkanNomor(row)}
                  </span>
                  {row.referensi ? (
                    <span className="hidden truncate font-label text-[11px] text-muted-foreground sm:inline">
                      {labelReferensi(row.referensi)}
                    </span>
                  ) : null}
                </button>
                <div className="flex shrink-0 items-center gap-2">
                  {sudah ? (
                    <span className={pillEmerald}>
                      <CheckIcon className="mr-1 size-3" />
                      Terkirim
                    </span>
                  ) : (
                    <a
                      className={tombolKirimKecil}
                      href={url}
                      onClick={() => tandaiTerkirim(index)}
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      <SendIcon className="size-3" />
                      <span className="whitespace-nowrap">Kirim WhatsApp</span>
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {status === "ditolak" ? (
          <p className="text-pretty font-sans text-xs leading-relaxed text-muted-foreground">
            Draf ditolak. Tidak ada pesan yang dikirim.
          </p>
        ) : null}

        {status === "ditunda" ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-pretty font-sans text-xs leading-relaxed text-muted-foreground">
              Draf ditahan dan masuk antrean Approval Gate.
            </p>
            <button
              className={tombolSekunder}
              onClick={() => setStatus("menunggu")}
              type="button"
            >
              Lanjutkan Tinjau
            </button>
          </div>
        ) : null}

        {status === "menunggu" ? (
          <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <button
                className={tombolSekunder}
                onClick={() => {
                  setEditIndex(null);
                  setStatus("ditunda");
                }}
                type="button"
              >
                <ClockIcon className="size-3.5" />
                Nanti (Approval Gate)
              </button>
              <button
                className={tombolSekunder}
                onClick={() => {
                  setEditIndex(null);
                  setStatus("ditolak");
                }}
                type="button"
              >
                <XIcon className="size-3.5" />
                Tolak
              </button>
            </div>
            <a
              className={cn(tombolUtama, "w-full sm:ml-auto sm:w-auto")}
              href={urlAktif}
              onClick={() => setujuiDanKirim(activeIndex)}
              rel="noopener noreferrer"
              target="_blank"
            >
              <SendIcon className="size-3.5" />
              <span className="whitespace-nowrap">Setujui &amp; Kirim ({jumlahPenerima})</span>
            </a>
          </div>
        ) : null}

        {status === "disetujui" ? (
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
            <span className="inline-flex min-w-0 items-center gap-1.5 font-label text-xs text-muted-foreground">
              <ShieldCheckIcon className="size-3.5 shrink-0" />
              Otomatis tercatat di Audit Log
            </span>
            <span className="font-label text-xs tabular-nums text-muted-foreground">
              {jumlahTerkirim} dari {drafts.length} terkirim • maksimal 10 baris
            </span>
          </div>
        ) : null}

        {status === "disetujui" ? (
          <p className="text-pretty font-sans text-xs leading-relaxed text-muted-foreground">
            {semuaTerkirim
              ? "Semua pesan sudah ditandai terkirim."
              : "Buka tiap tautan Kirim WhatsApp untuk mengirim pesan."}
            {data.missing_number ? ` ${data.missing_number} baris tanpa nomor dilewati.` : ""}
          </p>
        ) : null}
      </div>
    </div>
  );
}
