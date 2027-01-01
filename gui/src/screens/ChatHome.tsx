import { ArrowUpIcon, BotIcon, CheckIcon, ChevronDownIcon, ChevronUpIcon, CircleCheckIcon, CopyIcon, LayersIcon, Link2OffIcon, LogInIcon, PaperclipIcon, RefreshCwIcon, ShieldCheckIcon, SparklesIcon, SquareIcon, TerminalIcon, ThumbsDownIcon, ThumbsUpIcon, TriangleAlertIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import avatarAgen from "@/assets/illustration/agent-owner.png";
import belumLoginIllustration from "@/assets/illustration/belum-login-illustration.png";
import { Markdown } from "@/components/Markdown";
import { WhatsAppCard, type WhatsAppPayload } from "@/components/WhatsAppCard";
import { ButtonDanger, ButtonPrimary, ButtonSecondary } from "@/components/pixel-button";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { isTauriRuntime } from "@/lib/api";
import { chatModelsRequest, chatStreamRequest } from "@/lib/api";
import { cn } from "@/lib/utils";

export type ModeChat = "chat" | "agen";

interface Step {
  id: string;
  agent: string;
  tool?: string;
  tujuan: string;
  status: string;
  hasil?: string;
}

type FeedbackPesan = "like" | "dislike";

interface Turn {
  id: number;
  userText: string;
  reply: string;
  steps: Step[];
  selesai: boolean;
  error?: string;
  needsApproval?: boolean;
  actionLabel?: string;
  whatsapp?: WhatsAppPayload;
  feedback?: FeedbackPesan;
  durasiMs?: number;
  convId?: number;
}

interface FileItem {
  name: string;
  size?: number;
  mod_time?: string;
}

const CHIPS = [
  { label: "Ringkas omzet penjualan.csv", prompt: "Ringkas omzet dari penjualan.csv" },
  { label: "Cek stok menipis", prompt: "Cek item menipis di produk_stok.csv" },
  { label: "Bandingkan 2 file penjualan", prompt: "Bandingkan penjualan.csv dan penjualan_toko.xlsx" },
];

const FITUR_TAMU = [
  { ikon: BotIcon, judul: "Agen Utama", deskripsi: "Terima perintah bahasa alami dan rangkum keputusan siap pakai." },
  { ikon: LayersIcon, judul: "2 Sub-Agent Paralel", deskripsi: "Cek data POS, stok gudang, dan draf pesan di belakang layar." },
  { ikon: ShieldCheckIcon, judul: "Approval Gate", deskripsi: "Setiap aksi sensitif tetap terkunci menunggu persetujuan Owner." },
];

const pillEmerald = "font-label text-xs px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200";
const pillBlue = "font-label text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 dark:bg-blue-950/60 dark:text-blue-200";

function ambilSumber(): Promise<{ folders: string[]; count: number }> {
  return (async () => {
    try {
      if (isTauriRuntime()) {
        const { invoke } = await import("@tauri-apps/api/core");
        const rows = await invoke<{ folder: string }[]>("list_saved_sources");
        return {
          folders: Array.from(new Set(rows.map((r) => r.folder).filter(Boolean))),
          count: rows.length,
        };
      }
    } catch {
      // fallback localStorage
    }
    try {
      const raw = localStorage.getItem("bisa.local.sources");
      if (raw) {
        const rows = JSON.parse(raw) as { folder: string }[];
        return {
          folders: Array.from(new Set(rows.map((r) => r.folder).filter(Boolean))),
          count: rows.length,
        };
      }
    } catch {
      // abaikan
    }
    return { folders: [], count: 0 };
  })();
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

function TracePill({ steps, durasiMs, selesai = false }: { steps: Step[]; durasiMs?: number; selesai?: boolean }) {
  const [open, setOpen] = useState(!selesai);
  useEffect(() => {
    setOpen(!selesai);
  }, [selesai]);
  const terbuka = !selesai || open;
  const agentName = steps[0]?.agent || "Pengumpul Data";
  const selesaiAgents = Array.from(new Set(steps.filter((s) => s.status === "selesai").map((s) => s.agent || "Sub-Agent")));
  const pakaiRingkasan = selesaiAgents.length >= 2;
  const label = pakaiRingkasan
    ? `${selesaiAgents.length} Sub-Agent selesai dalam ${((durasiMs ?? 0) / 1000).toFixed(1)} dtk`
    : `${agentName} • ${steps.length} tool call${steps.length > 1 ? "s" : ""}`;
  return (
    <div className="overflow-hidden rounded-md border border-border bg-card">
      <button
        aria-expanded={terbuka}
        className={cn(
          "flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors",
          selesai ? "cursor-pointer hover:bg-muted/50" : "cursor-default",
        )}
        onClick={() => {
          if (selesai) setOpen((v) => !v);
        }}
        type="button"
      >
        <div className="flex min-w-0 items-center gap-2">
          {pakaiRingkasan ? <SparklesIcon className="size-4 shrink-0 text-blue-600" /> : <TerminalIcon className="size-4 shrink-0 text-blue-600" />}
          <span className="truncate font-label text-xs text-foreground">{label}</span>
        </div>
        {terbuka ? <ChevronUpIcon className="size-4 shrink-0 text-muted-foreground" /> : <ChevronDownIcon className="size-4 shrink-0 text-muted-foreground" />}
      </button>
      {terbuka ? (
        <div className="flex flex-col gap-2 border-t border-border bg-muted/30 px-3.5 py-2.5">
          {steps.map((s) => (
            <div className="flex items-center justify-between gap-3" key={s.id}>
              <div className="flex min-w-0 items-center gap-2">
                {s.status === "selesai" ? <CircleCheckIcon className="size-3.5 shrink-0 text-emerald-600" /> : <span className="size-2 shrink-0 rounded-full bg-blue-600" />}
                <span className="truncate font-label text-xs text-foreground">{s.tool || s.agent}</span>
                <span className="truncate font-label text-xs text-muted-foreground">{s.tujuan || "folder_sumber/"}</span>
              </div>
              <span className="shrink-0 font-label text-xs text-muted-foreground tabular-nums">{s.status === "selesai" ? "Selesai" : s.status === "gagal" ? "Gagal" : "Berjalan"}</span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function FileListCard({ files }: { files: FileItem[] }) {
  return (
    <div className="flex flex-col gap-3 rounded-lg rounded-tl-sm border border-border bg-card p-4 shadow-sm">
      <p className="font-sans text-[15px] leading-6 text-foreground">
        Tersedia <strong>{files.length} file</strong> di folder sumber Anda:
      </p>
      <div className="divide-y divide-border rounded-md border border-border bg-muted/30">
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
  onFeedback: (id: number, konten: string, feedback: FeedbackPesan | "", convId?: number) => void;
}) {
  const [tersalin, setTersalin] = useState(false);
  const hanyaDaftarFile = turn.steps.length > 0 && turn.steps.every((s) => s.tool === "list_files");
  const fileStep = hanyaDaftarFile
    ? turn.steps.find((s) => s.tool === "list_files" && s.status === "selesai")
    : undefined;
  const files = parseListFiles(fileStep?.hasil);
  const menunggu = !turn.selesai && !turn.reply && !turn.error;
  const terkonfirmasi = turn.needsApproval && turn.actionLabel === "Dikonfirmasi";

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
    <div className="flex items-start gap-3">
      <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-card">
        <img alt="Agen Utama BISA" className="size-full object-cover" src={avatarAgen} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-label text-xs text-foreground">Agen Utama BISA</span>
          <span className={turn.selesai ? pillEmerald : pillBlue}>{menunggu ? `Memproses • ${turn.steps.length} tool call` : turn.selesai ? "Selesai" : "Memproses"}</span>
        </div>

        {turn.steps.length > 0 && tampilkanThinking ? <TracePill durasiMs={turn.durasiMs} selesai={turn.selesai} steps={turn.steps} /> : null}

        {menunggu ? (
          <div className="inline-flex items-center gap-2.5 self-start rounded-lg rounded-tl-sm border border-border bg-card px-4 py-3 shadow-sm">
            <span className="size-3.5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
            <span className="font-label text-xs text-muted-foreground tabular-nums">
              {turn.steps[turn.steps.length - 1]?.tool || "agen"}
              {turn.steps[turn.steps.length - 1]?.tujuan ? ` – ${turn.steps[turn.steps.length - 1].tujuan}` : " – Memproses..."}
            </span>
          </div>
        ) : null}

        {files.length > 0 ? <FileListCard files={files} /> : null}

        {turn.whatsapp ? <WhatsAppCard data={turn.whatsapp} /> : null}

        {turn.reply ? (
          <div className="flex flex-col gap-3 rounded-lg rounded-tl-sm border border-border bg-card p-4 shadow-sm">
            <div className="font-sans text-[15px] leading-6 text-foreground">
              <Markdown text={turn.reply} />
            </div>
            {turn.needsApproval ? (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-sm border px-3.5 py-2 transition-transform", terkonfirmasi ? "border-emerald-500/40 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200" : "border-2 border-foreground bg-blue-600 text-white shadow-[2px_2px_0_#0f172a] hover:translate-x-px hover:translate-y-px dark:shadow-[2px_2px_0_#93c5fd]")}
                  disabled={terkonfirmasi}
                  onClick={() => onSetuju(turn.id)}
                  type="button"
                >
                  <CircleCheckIcon className="size-4" />
                  <span className="whitespace-nowrap font-label text-xs font-medium">{terkonfirmasi ? "Dikonfirmasi" : turn.actionLabel || "Setujui Draf Aksi"}</span>
                </button>
                <span className="font-label text-xs text-muted-foreground">{terkonfirmasi ? "Draf disetujui Owner" : "Draf menunggu persetujuan Owner (tidak dikirim otomatis)"}</span>
              </div>
            ) : null}
            {turn.selesai ? (
              <div className="flex flex-wrap items-center gap-1 border-t border-border pt-2">
                <button
                  aria-label="Salin"
                  className="inline-flex items-center gap-1 rounded px-2 py-1 font-label text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  onClick={() => void salinBalasan()}
                  title="Salin"
                  type="button"
                >
                  {tersalin ? <CheckIcon className="size-3.5 text-emerald-600" /> : <CopyIcon className="size-3.5" />}
                  <span className="sr-only">Salin</span>
                </button>
                {tersalin ? <span className="font-label text-xs text-emerald-700 dark:text-emerald-300">Tersalin</span> : null}
                <button
                  aria-label="Ulangi"
                  className="inline-flex items-center gap-1 rounded px-2 py-1 font-label text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  onClick={() => onRetry(turn.userText)}
                  title="Ulangi"
                  type="button"
                >
                  <RefreshCwIcon className="size-3.5" />
                  <span className="sr-only">Ulangi</span>
                </button>
                <span className="mx-1 h-4 w-px bg-border" />
                <button
                  aria-label="Suka"
                  aria-pressed={turn.feedback === "like"}
                  className={cn(
                    "inline-flex items-center gap-1 rounded px-2 py-1 font-label text-xs transition-colors hover:bg-muted",
                    turn.feedback === "like" ? "text-blue-600" : "text-muted-foreground hover:text-foreground",
                  )}
                  onClick={() => pilihFeedback("like")}
                  title="Suka"
                  type="button"
                >
                  <ThumbsUpIcon className="size-3.5" />
                  <span className="sr-only">Suka</span>
                </button>
                <button
                  aria-label="Tidak suka"
                  aria-pressed={turn.feedback === "dislike"}
                  className={cn(
                    "inline-flex items-center gap-1 rounded px-2 py-1 font-label text-xs transition-colors hover:bg-muted",
                    turn.feedback === "dislike" ? "text-red-600" : "text-muted-foreground hover:text-foreground",
                  )}
                  onClick={() => pilihFeedback("dislike")}
                  title="Tidak suka"
                  type="button"
                >
                  <ThumbsDownIcon className="size-3.5" />
                  <span className="sr-only">Tidak suka</span>
                </button>
              </div>
            ) : null}
          </div>
        ) : null}

        {turn.error ? (() => {
          const pesan = turn.error.toLowerCase();
          const judul = pesan.includes("limit") || pesan.includes("kuota") || pesan.includes("token")
            ? "Batas pemakaian tercapai"
            : pesan.includes("model")
              ? "Model tidak tersedia"
              : "Terjadi kendala";
          const saran = pesan.includes("limit") || pesan.includes("kuota") || pesan.includes("token")
            ? "Tunggu beberapa saat atau pilih model lain, lalu coba lagi."
            : "Coba lagi beberapa saat lagi atau pilih model lain.";
          return (
            <div className="flex items-start gap-3 rounded-xl border border-amber-200/80 bg-amber-50/60 p-3.5 shadow-xs dark:border-amber-900/60 dark:bg-amber-950/25 sm:p-4">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300">
                <TriangleAlertIcon className="size-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-title text-sm font-semibold text-foreground">{judul}</p>
                <p className="mt-0.5 text-pretty font-sans text-xs leading-relaxed text-muted-foreground">
                  {turn.error}
                </p>
                <p className="mt-1 text-pretty font-sans text-xs leading-relaxed text-muted-foreground/80">{saran}</p>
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
        })() : null}
      </div>
    </div>
  );
}

const CONV_KEY = "bisa.conversations";

interface ChatRow {
  id?: number;
  role: string;
  content: string;
  feedback?: string;
  metadata?: string;
}

function normalisasiFeedback(nilai?: string): FeedbackPesan | undefined {
  return nilai === "like" || nilai === "dislike" ? nilai : undefined;
}

function bacaWhatsApp(metadata?: string): WhatsAppPayload | undefined {
  if (!metadata) return undefined;
  try {
    const parsed = JSON.parse(metadata) as { whatsapp?: WhatsAppPayload };
    return parsed.whatsapp;
  } catch {
    return undefined;
  }
}

interface ConvRow {
  id: number;
  title: string;
}

function chatKey(id: number | string) {
  return `bisa.chat.${id}`;
}

async function muatRiwayatChat(id: number | string): Promise<ChatRow[]> {
  try {
    if (isTauriRuntime()) {
      const { invoke } = await import("@tauri-apps/api/core");
      const rows = await invoke<ChatRow[]>("list_chat_messages", { conversationId: Number(id) });
      return rows.map((r) => ({ id: r.id, role: r.role, content: r.content, feedback: r.feedback, metadata: r.metadata }));
    }
  } catch {
    // fallback localStorage
  }
  try {
    const raw = localStorage.getItem(chatKey(id));
    if (raw) return JSON.parse(raw) as ChatRow[];
  } catch {
    // abaikan
  }
  return [];
}

async function simpanChat(
  id: number | string,
  role: string,
  content: string,
  metadata = "",
) {
  if (!content.trim()) return;
  try {
    if (isTauriRuntime()) {
      const { invoke } = await import("@tauri-apps/api/core");
      await invoke("save_chat_message", {
        conversationId: Number(id),
        role,
        content,
        metadata,
      });
      return;
    }
  } catch {
    // fallback
  }
  try {
    const rows = await muatRiwayatChat(id);
    rows.push({ role, content, feedback: "", metadata });
    localStorage.setItem(chatKey(id), JSON.stringify(rows));
  } catch {
    // abaikan
  }
}

async function simpanFeedback(
  id: number | string,
  content: string,
  feedback: FeedbackPesan | "",
) {
  try {
    if (isTauriRuntime()) {
      const { invoke } = await import("@tauri-apps/api/core");
      await invoke("set_chat_feedback", {
        conversationId: Number(id),
        content,
        feedback,
      });
      return;
    }
  } catch {
    // fallback localStorage
  }
  try {
    const rows = await muatRiwayatChat(id);
    for (let i = rows.length - 1; i >= 0; i--) {
      if (rows[i].role === "assistant" && rows[i].content === content) {
        rows[i] = { ...rows[i], feedback };
        break;
      }
    }
    localStorage.setItem(chatKey(id), JSON.stringify(rows));
  } catch {
    // abaikan
  }
}

async function buatPercakapan(title: string): Promise<number> {
  try {
    if (isTauriRuntime()) {
      const { invoke } = await import("@tauri-apps/api/core");
      return await invoke<number>("create_conversation", { title });
    }
  } catch {
    // fallback
  }
  const id = Date.now();
  try {
    const rows = JSON.parse(localStorage.getItem(CONV_KEY) ?? "[]") as ConvRow[];
    rows.unshift({ id, title });
    localStorage.setItem(CONV_KEY, JSON.stringify(rows));
  } catch {
    // abaikan
  }
  return id;
}

export function ChatHome({ onKirim, resetToken, conversationId = null, onConversationCreated, guest = false, onLogin }: ChatHomeProps) {
  const [teks, setTeks] = useState("");
  const [mengirim, setMengirim] = useState(false);
  const [model, setModel] = useState("");
  const [daftarModel, setDaftarModel] = useState<string[]>([]);
  const [tampilkanThinking, setTampilkanThinking] = useState(true);
  const [konteks, setKonteks] = useState({ tokens: 0, limit: 128000 });
  const [turns, setTurns] = useState<Turn[]>([]);
  const nextId = useRef(1);
  const inputRef = useRef<HTMLInputElement>(null);
  const threadRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const ikutiBawahRef = useRef(true);
  const resetAwal = useRef(true);
  const convBaruRef = useRef<number | null>(null);

  function resetChat() {
    setTurns([]);
    setTeks("");
    inputRef.current?.focus();
  }

  useEffect(() => {
    if (resetAwal.current) {
      resetAwal.current = false;
      return;
    }
    resetChat();
  }, [resetToken]);

  const convNum = conversationId && /^\d+$/.test(conversationId) ? Number(conversationId) : null;
  useEffect(() => {
    if (convNum == null || guest) return;
    // percakapan yang baru dibuat dari kirim pesan sudah punya giliran berjalan; jangan timpa riwayat
    if (convBaruRef.current === convNum) {
      convBaruRef.current = null;
      return;
    }
    void muatRiwayatChat(convNum).then((rows) => {
      const hasil: Turn[] = [];
      let id = 1;
      for (let i = 0; i < rows.length; i++) {
        if (rows[i].role === "user") {
          const asisten = rows[i + 1]?.role === "assistant" ? rows[i + 1] : null;
          const next = asisten?.content ?? "";
          hasil.push({
            id: id++,
            userText: rows[i].content,
            reply: next,
            steps: [],
            selesai: true,
            feedback: normalisasiFeedback(asisten?.feedback),
            whatsapp: bacaWhatsApp(asisten?.metadata),
            convId: convNum ?? undefined,
          });
          if (next) i++;
        }
      }
      setTurns(hasil);
      nextId.current = id;
    });
  }, [convNum, guest]);

  useEffect(() => {
    if (guest) return;
    chatModelsRequest()
      .then((res) => {
        const models = res.models ?? [];
        setDaftarModel(models);
        setModel((prev) => (prev && models.includes(prev) ? prev : (res.default ?? models[0] ?? "")));
      })
      .catch(() => undefined);
  }, [guest]);

  useEffect(() => {
    const el = threadRef.current;
    if (el && ikutiBawahRef.current) el.scrollTop = el.scrollHeight;
  }, [turns]);

  async function kirimPesan(teksKirim: string) {
    const bersih = teksKirim.trim();
    if (guest || !bersih || mengirim) return;
    const mulai = Date.now();
    ikutiBawahRef.current = true;
    setMengirim(true);
    setTeks("");
    const id = nextId.current++;
    setTurns((prev) => [...prev, { id, userText: bersih, reply: "", steps: [], selesai: false }]);
    onKirim?.(bersih, "agen");

    const { folders } = await ambilSumber();
    let convId = convNum;
    if (convId == null) {
      const judul = bersih.length > 42 ? `${bersih.slice(0, 42)}…` : bersih;
      convId = await buatPercakapan(judul);
      convBaruRef.current = convId;
      onConversationCreated?.(convId, judul);
    }
    void simpanChat(convId, "user", bersih);
    let balasan = "";
    let whatsappTerkirim: WhatsAppPayload | undefined;
    let steps: Step[] = [];
    const perbarui = (patch: Partial<Turn>) => {
      setTurns((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch, convId } : t)));
    };
    perbarui({ convId });
    const controller = new AbortController();
    abortRef.current = controller;
    let timedOut = false;
    const watchdog = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 120000);

    try {
      const riwayat = turns.flatMap((t) => [{ role: "user" as const, content: t.userText }, ...(t.reply ? [{ role: "assistant" as const, content: t.reply }] : [])]);
      await chatStreamRequest([...riwayat, { role: "user", content: bersih }], {
        model,
        mode: "agen",
        folders,
        signal: controller.signal,
        onEvent: (ev) => {
          if (ev.type === "agent_status") {
            const ada = steps.some((s) => s.id === ev.id);
            if (ada) {
              steps = steps.map((s) =>
                s.id === ev.id
                  ? {
                      ...s,
                      agent: ev.agent || s.agent,
                      tool: ev.tool ?? s.tool,
                      status: ev.status,
                      hasil: ev.hasil ?? s.hasil,
                    }
                  : s,
              );
            } else {
              steps = [
                ...steps,
                {
                  id: ev.id,
                  agent: ev.agent,
                  tool: ev.tool,
                  tujuan: ev.tujuan ?? "",
                  status: ev.status,
                  hasil: ev.hasil,
                },
              ];
            }
            perbarui({ steps });
          } else if (ev.type === "delta") {
            balasan += ev.content;
            perbarui({ reply: balasan });
          } else if (ev.type === "done") {
            balasan = ev.content || balasan;
            whatsappTerkirim = ev.whatsapp;
            perbarui({
              reply: balasan,
              selesai: true,
              needsApproval: ev.needs_approval ?? false,
              actionLabel: ev.action_label,
              whatsapp: ev.whatsapp,
              durasiMs: Date.now() - mulai,
            });
            if (ev.context_tokens != null) {
              setKonteks({ tokens: ev.context_tokens, limit: ev.context_limit ?? 128000 });
            }
          } else if (ev.type === "error") {
            perbarui({ error: ev.message, selesai: true });
          }
        },
      });
      perbarui({ selesai: true, durasiMs: Date.now() - mulai });
      if (balasan && convId != null) {
        const metadata = whatsappTerkirim ? JSON.stringify({ whatsapp: whatsappTerkirim }) : "";
        await simpanChat(convId, "assistant", balasan, metadata);
      }
    } catch (err) {
      const aborted = err instanceof DOMException && err.name === "AbortError";
      const pesan = timedOut ? "Waktu habis – proses dihentikan otomatis." : aborted ? "Proses dihentikan oleh pengguna." : `Gagal memproses permintaan: ${err instanceof Error ? err.message : "kesalahan tidak diketahui"}`;
      perbarui({
        reply: balasan || pesan,
        error: aborted || timedOut ? undefined : pesan,
        selesai: true,
      });
    } finally {
      window.clearTimeout(watchdog);
      abortRef.current = null;
      setMengirim(false);
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (guest) return;
    void kirimPesan(teks);
  }

  const kosong = turns.length === 0;
  const modelItems = daftarModel.map((m) => ({ label: m, value: m }));
  const selectedModel =
    modelItems.find((item) => item.value === model) ??
    modelItems[0] ?? { label: "Belum ada model", value: "" };

  return (
    <div className="flex h-full min-h-0 w-full min-w-0 flex-col overflow-hidden">
      {/* Hanya area ini yang di-scroll, jadi kotak chat selalu diam di bawah */}
      <div
        className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain"
        id="chat-thread"
        onScroll={(e) => {
          const el = e.currentTarget;
          ikutiBawahRef.current = el.scrollHeight - el.scrollTop - el.clientHeight <= 80;
        }}
        ref={threadRef}
      >
        <div className={cn("mx-auto flex min-h-full w-full flex-col gap-5 px-4 py-6 sm:px-6", guest ? "max-w-3xl py-8" : "max-w-4xl")}>
          {guest ? (
            <div className="flex flex-1 items-center justify-center">
              <section className="flex w-full flex-col items-center gap-5 rounded-lg border bg-card p-6 text-center shadow-sm sm:p-8">
                <div className="flex w-40 items-center justify-center sm:w-48">
                  <img alt="Ilustrasi Agen Utama dan 2 Sub-Agent BISA menunggu koneksi login web" className="h-auto max-h-24 w-full object-contain [image-rendering:pixelated] sm:max-h-28" src={belumLoginIllustration} />
                </div>

                <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
                  <Link2OffIcon className="size-4" />
                  <span className="font-label text-xs">Belum Terhubung ke Web</span>
                </div>

                <div className="flex max-w-md flex-col gap-2">
                  <h1 className="text-balance font-title text-2xl font-semibold tracking-tight text-foreground">Login untuk Menghubungkan Chat</h1>
                  <p className="text-pretty font-sans text-sm text-muted-foreground">Hubungkan aplikasi dengan akun web BISA agar Agen Utama &amp; 2 Sub-Agent siap digunakan.</p>
                </div>

                <ButtonPrimary className="mt-1 h-8 gap-1.5 px-3 py-1 text-xs" onClick={onLogin} type="button">
                  <LogInIcon className="size-3.5" />
                  Login via Web
                </ButtonPrimary>

                <div className="mt-1 grid w-full grid-cols-1 gap-3 border-t border-border pt-5 text-left sm:grid-cols-3">
                  {FITUR_TAMU.map(({ ikon: Ikon, judul, deskripsi }) => (
                    <div className="flex flex-col gap-2 rounded-md border bg-muted/40 p-3" key={judul}>
                      <div className="flex items-center gap-1.5 text-blue-600">
                        <Ikon className="size-4" />
                        <span className="font-label text-xs font-medium text-foreground">{judul}</span>
                      </div>
                      <p className="text-balance font-sans text-xs leading-relaxed text-muted-foreground">{deskripsi}</p>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          ) : kosong ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
              <div className="flex size-12 items-center justify-center rounded-full border border-blue-600/25 bg-blue-50 dark:bg-blue-950/50">
                <SparklesIcon className="size-5 text-blue-600" />
              </div>
              <h1 className="font-title text-2xl font-semibold tracking-tight text-foreground">Ada yang bisa dibantu hari ini?</h1>
              <p className="max-w-lg font-sans text-sm text-muted-foreground">Tanyakan penjualan, stok, atau data usaha Anda.</p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                {CHIPS.map((chip) => (
                  <button className="cursor-pointer rounded border border-border px-3 py-1 font-label text-xs text-muted-foreground transition-colors hover:border-blue-600 hover:text-foreground" key={chip.label} onClick={() => void kirimPesan(chip.prompt)} type="button">
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          {turns.map((turn) => (
            <div className="flex flex-col gap-5" key={turn.id}>
              <div className="flex justify-end">
                <div className="max-w-lg rounded-lg rounded-tr-sm bg-blue-600 px-4 py-3 text-white shadow-sm">
                  <p className="whitespace-pre-wrap font-sans text-[15px] leading-6">{turn.userText}</p>
                </div>
              </div>
              <TurnAgen
                onFeedback={(turnId, konten, feedback, convId) => {
                  setTurns((prev) =>
                    prev.map((t) =>
                      t.id === turnId ? { ...t, feedback: feedback || undefined } : t,
                    ),
                  );
                  if (convId != null) void simpanFeedback(convId, konten, feedback);
                }}
                onRetry={(teksUlang) => void kirimPesan(teksUlang)}
                onSetuju={(turnId) => setTurns((prev) => prev.map((t) => (t.id === turnId ? { ...t, actionLabel: "Dikonfirmasi" } : t)))}
                tampilkanThinking={tampilkanThinking}
                turn={turn}
              />
            </div>
          ))}
        </div>
      </div>

      <footer className={cn("mx-auto w-full max-w-4xl shrink-0 px-4 pb-3 sm:px-6", guest && "opacity-60")}>
        <form className="rounded border-2 border-slate-900 bg-card px-2 py-1.5 shadow-[2px_2px_0_#0f172a] focus-within:border-blue-600 dark:border-slate-400 dark:shadow-[2px_2px_0_#94a3b8] dark:focus-within:border-blue-400" id="composer-form" onSubmit={submit}>
          <label className="sr-only" htmlFor="chat-input">
            Tulis pertanyaan tentang data usaha Anda
          </label>
          <input autoComplete="off" className="h-9 w-full border-0 bg-transparent px-2 font-sans text-sm text-foreground placeholder:text-muted-foreground focus:ring-0 focus:outline-none" disabled={guest} id="chat-input" onChange={(e) => setTeks(e.target.value)} placeholder={guest ? "Masuk untuk mulai bertanya..." : "Tanya tentang penjualan atau stok..."} ref={inputRef} type="text" value={teks} />
          <div className="flex items-center gap-2">
            <button aria-label="Lampirkan file" className="flex size-7 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground disabled:pointer-events-none" disabled={guest} title="Lampirkan file" type="button">
              <PaperclipIcon className="size-4" />
            </button>
            <Select
              disabled={guest}
              items={modelItems}
              onValueChange={(next) => {
                if (next) setModel(next.value);
              }}
              value={selectedModel}
            >
              <SelectTrigger aria-label="Pilih model AI" className="w-40 min-w-0 rounded data-[size=sm]:rounded" size="sm">
                <SelectValue>{(item: { label: string; value: string }) => <span className="font-label text-xs tabular-nums">{item.label}</span>}</SelectValue>
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false} className="rounded">
                <SelectGroup>
                  {modelItems.map((item) => (
                    <SelectItem className="rounded" key={item.value} value={item}>
                      <span className="font-label text-xs tabular-nums">{item.label}</span>
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            <button aria-pressed={tampilkanThinking} className={cn("h-7 shrink-0 whitespace-nowrap rounded px-2 font-label text-xs transition-colors disabled:pointer-events-none", tampilkanThinking ? "bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-200" : "text-muted-foreground hover:bg-muted")} disabled={guest} onClick={() => setTampilkanThinking((v) => !v)} type="button">
              Thinking
            </button>
            <span className="ml-auto hidden whitespace-nowrap font-label text-[11px] tabular-nums text-muted-foreground sm:inline" title="Pemakaian konteks">
              {(konteks.tokens / 1000).toFixed(1)}k / {(konteks.limit / 1000).toFixed(0)}k
            </span>
            {mengirim ? (
              <ButtonDanger aria-label="Hentikan" className="ml-auto size-8 shrink-0 px-0 py-0 sm:ml-0" id="btn-stop" onClick={() => abortRef.current?.abort()} title="Hentikan" type="button">
                <SquareIcon className="size-3.5" />
              </ButtonDanger>
            ) : (
              <ButtonPrimary aria-label="Kirim" className="ml-auto size-8 shrink-0 px-0 py-0 sm:ml-0" disabled={guest || !teks.trim()} id="btn-send" title="Kirim" type="submit">
                <ArrowUpIcon className="size-4" />
              </ButtonPrimary>
            )}
          </div>
        </form>
      </footer>
    </div>
  );
}

interface ChatHomeProps {
  onKirim?: (teks: string, mode: ModeChat) => void;
  resetToken?: number;
  conversationId?: string | null;
  onConversationCreated?: (id: number, title: string) => void;
  guest?: boolean;
  onLogin?: () => void;
}
