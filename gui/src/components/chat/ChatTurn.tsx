import {
  CheckIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  CopyIcon,
  RefreshCwIcon,
  SparklesIcon,
  ThumbsDownIcon,
  ThumbsUpIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import avatarAgen from "@/assets/illustration/avatar-bot-illustration.png";
import { Markdown } from "@/components/Markdown";
import { WhatsAppCard } from "@/components/WhatsAppCard";
import { ButtonSecondary } from "@/components/pixel-button";
import { cn } from "@/lib/utils";
import { ChatActionCard } from "./ChatActionCard";
import type { FeedbackPesan, Step, Turn } from "./types";

interface FileItem {
  name: string;
  size?: number;
  mod_time?: string;
}

function parseListFiles(hasil?: string): FileItem[] {
  if (!hasil) return [];
  try {
    const parsed = JSON.parse(hasil);
    if (Array.isArray(parsed)) return parsed as FileItem[];
  } catch {
    // bukan JSON list file
  }
  return [];
}

function formatSize(bytes?: number) {
  if (bytes == null) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1).replace(".", ",")} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}

function formatTime(iso?: string) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")} WIB`;
}

function ringkasHasil(hasil?: string) {
  if (!hasil) return "";
  const bersih = hasil.replace(/[{}[\]"]/g, " ").replace(/\s+/g, " ").trim();
  return bersih.length > 140 ? `${bersih.slice(0, 140)}…` : bersih;
}

function TracePanel({ steps, durasiMs, selesai = false }: { steps: Step[]; durasiMs?: number; selesai?: boolean }) {
  const [open, setOpen] = useState(!selesai);
  useEffect(() => {
    setOpen(!selesai);
  }, [selesai]);
  const terbuka = !selesai || open;
  const jumlahSelesai = steps.filter((s) => s.status !== "berjalan").length;
  const jumlahBekerja = selesai ? jumlahSelesai : steps.length;
  const dtk = ((durasiMs ?? 0) / 1000).toFixed(1).replace(".", ",");
  const label = selesai
    ? `${jumlahSelesai} Sub-Agent selesai dalam ${dtk} dtk`
    : `${jumlahBekerja} Sub-Agent bekerja…`;

  return (
    <div className="max-w-full self-start">
      <button
        aria-expanded={terbuka}
        className={cn(
          "inline-flex items-center gap-2 rounded-lg bg-muted/60 px-3 py-1.5 text-left text-muted-foreground transition-colors",
          selesai ? "cursor-pointer hover:bg-muted hover:text-foreground" : "cursor-default",
        )}
        onClick={() => {
          if (selesai) setOpen((v) => !v);
        }}
        type="button"
      >
        <SparklesIcon className="size-4 shrink-0 text-blue-600" />
        <span className="font-label text-xs tabular-nums">{label}</span>
        {terbuka ? <ChevronUpIcon className="size-4 shrink-0" /> : <ChevronDownIcon className="size-4 shrink-0" />}
      </button>
      {terbuka ? (
        <div className="mt-2 flex flex-col gap-2.5 border-l-2 border-border py-1 pl-3.5">
          {steps.map((s, index) => (
            <div className="flex items-start justify-between gap-3" key={s.id}>
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="font-label text-xs text-foreground">
                  Sub-Agent {String(index + 1).padStart(2, "0")} • {s.agent || "Sub-Agent"}
                </span>
                <p className="text-pretty font-sans text-xs leading-relaxed text-muted-foreground">
                  <span className="font-label">{s.tool || s.agent}</span>
                  {s.tujuan ? <span> • {s.tujuan}</span> : null}
                </p>
                {selesai && s.status === "selesai" && ringkasHasil(s.hasil) ? (
                  <p className="line-clamp-2 text-pretty font-sans text-xs leading-relaxed text-muted-foreground/80 tabular-nums">
                    {ringkasHasil(s.hasil)}
                  </p>
                ) : null}
              </div>
              <span
                className={cn(
                  "inline-flex shrink-0 items-center rounded-full px-2 py-0.5 font-label text-xs",
                  s.status === "selesai"
                    ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200"
                    : s.status === "gagal"
                      ? "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-200"
                      : "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-200",
                )}
              >
                {s.status === "selesai" ? "Selesai" : s.status === "gagal" ? "Gagal" : "Berjalan"}
              </span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function FileListCard({ files }: { files: FileItem[] }) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-sm">
      <p className="font-sans text-[15px] leading-6 text-foreground">
        Tersedia <strong>{files.length} file</strong> di folder sumber Anda:
      </p>
      <div className="divide-y divide-border rounded-lg border border-border bg-muted/30">
        {files.map((f) => (
          <div className="flex items-center justify-between gap-3 px-3.5 py-2.5" key={f.name}>
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="font-label text-xs font-medium text-blue-600">FILE</span>
              <span className="truncate font-label text-xs font-medium text-foreground">{f.name}</span>
            </div>
            <span className="shrink-0 font-label text-xs text-muted-foreground tabular-nums">
              {formatSize(f.size)}
              {f.mod_time ? ` • ${formatTime(f.mod_time)}` : ""}
            </span>
          </div>
        ))}
      </div>
      <p className="font-sans text-[15px] leading-6 text-muted-foreground">Semuanya siap dibaca. File mana yang ingin Anda periksa atau analisis?</p>
    </div>
  );
}

function TurnAgen({
  turn,
  tampilkanThinking,
  onSetuju,
  onRetry,
  onFeedback,
}: {
  turn: Turn;
  tampilkanThinking: boolean;
  onSetuju: (id: number) => void;
  onRetry: (teks: string) => void;
  onFeedback: (id: number, konten: string, feedback: FeedbackPesan | "", convId?: string) => void;
}) {
  const [tersalin, setTersalin] = useState(false);
  const hanyaDaftarFile = turn.steps.length > 0 && turn.steps.every((s) => s.tool === "list_files");
  const fileStep = hanyaDaftarFile
    ? turn.steps.find((s) => s.tool === "list_files" && s.status === "selesai")
    : undefined;
  const files = parseListFiles(fileStep?.hasil);
  const menunggu = !turn.selesai && !turn.reply && !turn.error;
  const langkahTerakhir = turn.steps[turn.steps.length - 1];

  async function salinBalasan() {
    try {
      await navigator.clipboard.writeText(turn.reply);
    } catch {
      const area = document.createElement("textarea");
      area.value = turn.reply;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand("copy");
      } finally {
        document.body.removeChild(area);
      }
    }
    setTersalin(true);
    window.setTimeout(() => setTersalin(false), 1500);
  }

  function pilihFeedback(next: FeedbackPesan) {
    onFeedback(turn.id, turn.reply, turn.feedback === next ? "" : next, turn.convId);
  }

  return (
    <div className="flex items-start gap-3.5">
      <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-muted/40">
        <img
          alt="Agen Utama BISA"
          className="size-6 object-contain [image-rendering:pixelated]"
          src={avatarAgen}
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3.5">
        {!menunggu ? (
          <span className="sr-only" role="status">
            {turn.selesai ? "Selesai" : "Memproses"}
          </span>
        ) : null}

        {turn.steps.length > 0 && tampilkanThinking ? (
          <TracePanel durasiMs={turn.durasiMs} selesai={turn.selesai} steps={turn.steps} />
        ) : null}

        {menunggu ? (
          <div className="flex w-full max-w-xl flex-col gap-2.5 self-start" data-testid="ai-menjawab">
            <div className="inline-flex flex-wrap items-center gap-2.5 self-start rounded-lg border border-border bg-muted/40 px-3.5 py-2">
            <span className="size-3.5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
            <span className="font-label text-xs text-foreground tabular-nums">
              {`Memproses • ${turn.steps.length} tool call`}
            </span>
            <span className="font-label text-xs text-muted-foreground tabular-nums">
              {langkahTerakhir?.tool || "agen"}
              {langkahTerakhir?.tujuan ? ` – ${langkahTerakhir.tujuan}` : " – Memproses..."}
            </span>
            </div>
            <div
              aria-label="Agen sedang menjawab"
              aria-live="polite"
              className="flex flex-col gap-2.5 rounded-2xl rounded-tl-sm border border-border bg-card px-4 py-3.5 shadow-xs"
              role="status"
            >
              <span className="sr-only">Agen sedang menjawab...</span>
              <span aria-hidden="true" className="block h-3 w-5/6 animate-pulse rounded bg-muted" />
              <span aria-hidden="true" className="block h-3 w-full animate-pulse rounded bg-muted" />
              <span aria-hidden="true" className="block h-3 w-2/3 animate-pulse rounded bg-muted" />
            </div>
          </div>
        ) : null}

        {files.length > 0 ? <FileListCard files={files} /> : null}

        {turn.reply ? (
          <div className="flex max-w-xl flex-col gap-2 self-start rounded-2xl rounded-tl-sm border border-border bg-card px-4 py-3 font-sans text-sm font-normal leading-relaxed text-foreground shadow-xs">
            <Markdown text={turn.reply} />
          </div>
        ) : null}

        {turn.whatsapp ? (
          <WhatsAppCard data={turn.whatsapp} />
        ) : turn.needsApproval ? (
          <ChatActionCard onSetuju={onSetuju} turn={turn} />
        ) : null}

        {turn.reply && turn.selesai ? (
          <div className="flex flex-wrap items-center gap-1 text-muted-foreground">
            <button
              aria-label="Salin"
              className="inline-flex size-8 items-center justify-center rounded-lg transition-colors hover:bg-muted hover:text-foreground"
              onClick={() => void salinBalasan()}
              title="Salin respons"
              type="button"
            >
              {tersalin ? <CheckIcon className="size-4 text-emerald-600" /> : <CopyIcon className="size-4" />}
              <span className="sr-only">Salin</span>
            </button>
            {tersalin ? (
              <span className="font-label text-xs text-emerald-700 dark:text-emerald-300">Tersalin</span>
            ) : null}
            <button
              aria-label="Ulangi"
              className="inline-flex size-8 items-center justify-center rounded-lg transition-colors hover:bg-muted hover:text-foreground"
              onClick={() => onRetry(turn.userText)}
              title="Ulangi"
              type="button"
            >
              <RefreshCwIcon className="size-4" />
              <span className="sr-only">Ulangi</span>
            </button>
            <button
              aria-label="Suka"
              aria-pressed={turn.feedback === "like"}
              className={cn(
                "inline-flex size-8 items-center justify-center rounded-lg transition-colors hover:bg-muted",
                turn.feedback === "like" ? "text-blue-600" : "text-muted-foreground hover:text-foreground",
              )}
              onClick={() => pilihFeedback("like")}
              title="Respons membantu"
              type="button"
            >
              <ThumbsUpIcon className="size-4" />
              <span className="sr-only">Suka</span>
            </button>
            <button
              aria-label="Tidak suka"
              aria-pressed={turn.feedback === "dislike"}
              className={cn(
                "inline-flex size-8 items-center justify-center rounded-lg transition-colors hover:bg-muted",
                turn.feedback === "dislike" ? "text-red-600" : "text-muted-foreground hover:text-foreground",
              )}
              onClick={() => pilihFeedback("dislike")}
              title="Respons kurang tepat"
              type="button"
            >
              <ThumbsDownIcon className="size-4" />
              <span className="sr-only">Tidak suka</span>
            </button>
          </div>
        ) : null}

        {turn.error
          ? (() => {
              const pesan = turn.error.toLowerCase();
              const judul =
                pesan.includes("limit") || pesan.includes("kuota") || pesan.includes("token")
                  ? "Batas pemakaian tercapai"
                  : pesan.includes("model")
                    ? "Model tidak tersedia"
                    : "Terjadi kendala";
              const saran =
                pesan.includes("limit") || pesan.includes("kuota") || pesan.includes("token")
                  ? "Tunggu beberapa saat atau pilih model lain, lalu coba lagi."
                  : "Coba lagi beberapa saat lagi atau pilih model lain.";
              return (
                <div className="flex items-start gap-3 rounded-xl border border-amber-200/80 bg-amber-50/60 p-3.5 shadow-xs sm:p-4 dark:border-amber-900/60 dark:bg-amber-950/25">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300">
                    <TriangleAlertIcon className="size-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-title text-sm font-semibold text-foreground">{judul}</p>
                    <p className="mt-0.5 text-pretty font-sans text-xs leading-relaxed text-muted-foreground">
                      {turn.error}
                    </p>
                    <p className="mt-1 text-pretty font-sans text-xs leading-relaxed text-muted-foreground/80">
                      {saran}
                    </p>
                  </div>
                  <ButtonSecondary
                    className="shrink-0 gap-1.5 px-3 py-1.5 text-xs"
                    onClick={() => onRetry(turn.userText)}
                    type="button"
                  >
                    <RefreshCwIcon className="size-3.5" />
                    Coba lagi
                  </ButtonSecondary>
                </div>
              );
            })()
          : null}
      </div>
    </div>
  );
}

export function ChatTurn({
  turn,
  tampilkanThinking,
  onSetuju,
  onRetry,
  onFeedback,
}: {
  turn: Turn;
  tampilkanThinking: boolean;
  onSetuju: (id: number) => void;
  onRetry: (teks: string) => void;
  onFeedback: (id: number, konten: string, feedback: FeedbackPesan | "", convId?: string) => void;
}) {
  return (
    <div className="flex flex-col gap-7">
      <div className="flex justify-end">
        <div className="max-w-xl rounded-2xl rounded-br-sm border border-border bg-muted/50 px-4 py-3">
          <p className="text-pretty whitespace-pre-wrap font-sans text-[15px] leading-6 text-foreground">
            {turn.userText}
          </p>
        </div>
      </div>
      <TurnAgen
        onFeedback={onFeedback}
        onRetry={onRetry}
        onSetuju={onSetuju}
        tampilkanThinking={tampilkanThinking}
        turn={turn}
      />
    </div>
  );
}
