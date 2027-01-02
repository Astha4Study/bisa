import { ArrowUpIcon, BotIcon, LayersIcon, Link2OffIcon, LogInIcon, PaperclipIcon, ShieldCheckIcon, SparklesIcon, SquareIcon, XIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import belumLoginIllustration from "@/assets/illustration/belum-login-illustration.png";
import { ChatTurn } from "@/components/chat/ChatTurn";
import type { FeedbackPesan, Step, Turn } from "@/components/chat/types";
import type { WhatsAppPayload } from "@/components/WhatsAppCard";
import { ButtonDanger, ButtonPrimary } from "@/components/pixel-button";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  type ApiSession,
  type ChatSourceFile,
  chatModelsRequest,
  chatStreamRequest,
  createConversationRequest,
  getToken,
  idPercakapanAdaDiServer,
  ingatIdPercakapanServer,
  isTauriRuntime,
  listChatMessagesRequest,
  listDesktopSourcesRequest,
  saveChatFeedbackRequest,
  saveChatMessageRequest,
} from "@/lib/api";
import { cn } from "@/lib/utils";

export type ModeChat = "chat" | "agen";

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

interface SumberFolderRow {
  folder?: string;
  file_name?: string;
  file_path?: string;
  enabled?: boolean;
}

function folderDariSumber(row: SumberFolderRow): string {
  const folder = (row.folder ?? "").trim();
  if (folder) return folder;
  const filePath = (row.file_path ?? "").trim();
  const idx = Math.max(filePath.lastIndexOf("\\"), filePath.lastIndexOf("/"));
  return idx >= 0 ? filePath.slice(0, idx + 1) : "";
}

function namaDariSumber(row: SumberFolderRow): string {
  const nama = (row.file_name ?? "").trim();
  if (nama) return nama;
  const filePath = (row.file_path ?? "").trim();
  const idx = Math.max(filePath.lastIndexOf("\\"), filePath.lastIndexOf("/"));
  return idx >= 0 ? filePath.slice(idx + 1) : filePath;
}

async function ambilSumber(): Promise<{ folders: string[]; files: ChatSourceFile[]; names: string[]; count: number }> {
  const rows: SumberFolderRow[] = [];
  let files: ChatSourceFile[] = [];
  if (isTauriRuntime()) {
    try {
      const { invoke } = await import("@tauri-apps/api/core");
      const lokal = await invoke<SumberFolderRow[]>("list_saved_sources");
      if (Array.isArray(lokal)) rows.push(...lokal);
    } catch {
      // fallback localStorage
    }
    try {
      const { invoke } = await import("@tauri-apps/api/core");
      const isi = await invoke<ChatSourceFile[]>("read_chat_source_files");
      if (Array.isArray(isi)) files = isi;
    } catch {
      // command belum tersedia; server masih bisa membaca path lokal
    }
  }
  try {
    const raw = localStorage.getItem("bisa.local.sources");
    if (raw) {
      const lokal = JSON.parse(raw) as SumberFolderRow[];
      if (Array.isArray(lokal)) rows.push(...lokal);
    }
  } catch {
    // abaikan
  }
  if (getToken()) {
    try {
      const server = await listDesktopSourcesRequest();
      if (Array.isArray(server)) rows.push(...server);
    } catch {
      // server tidak tersedia; pakai sumber lokal
    }
  }
  const aktif = rows.filter((r) => r.enabled !== false);
  const folders = Array.from(new Set(aktif.map(folderDariSumber).filter(Boolean)));
  const names: string[] = [];
  const terlihat = new Set<string>();
  for (const row of aktif) {
    const nama = namaDariSumber(row);
    const kunci = nama.toLowerCase();
    if (!nama || terlihat.has(kunci)) continue;
    terlihat.add(kunci);
    names.push(nama);
  }
  return { folders, files, names, count: aktif.length };
}

const CONV_KEY = "bisa.conversations";

interface ChatRow {
  id?: number | string;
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
  id: string | number;
  title: string;
}

function chatKey(id: string) {
  return `bisa.chat.${id}`;
}

async function muatRiwayatChat(
  id: string,
  session?: ApiSession | null,
): Promise<ChatRow[]> {
  if (session && idPercakapanAdaDiServer(id)) {
    try {
      const rows = await listChatMessagesRequest(id);
      return rows.map((r) => ({
        id: r.id,
        role: r.role,
        content: r.content,
        feedback: r.feedback,
        metadata: r.metadata,
      }));
    } catch {
      // fallback lokal bila server tidak tersedia
    }
  }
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
  id: string,
  role: string,
  content: string,
  metadata = "",
  session?: ApiSession | null,
) {
  if (!content.trim()) return;
  if (session && idPercakapanAdaDiServer(id)) {
    try {
      await saveChatMessageRequest(id, role, content, metadata);
      return;
    } catch {
      // fallback lokal
    }
  }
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
  id: string,
  content: string,
  feedback: FeedbackPesan | "",
  session?: ApiSession | null,
) {
  if (session && idPercakapanAdaDiServer(id)) {
    try {
      await saveChatFeedbackRequest(id, content, feedback);
      return;
    } catch {
      // fallback lokal
    }
  }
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

async function buatPercakapan(
  title: string,
  session?: ApiSession | null,
): Promise<string> {
  if (session) {
    try {
      const conv = await createConversationRequest(title);
      ingatIdPercakapanServer(conv.id);
      return conv.id;
    } catch {
      // fallback lokal
    }
  }
  try {
    if (isTauriRuntime()) {
      const { invoke } = await import("@tauri-apps/api/core");
      const id = await invoke<number>("create_conversation", { title });
      return String(id);
    }
  } catch {
    // fallback
  }
  const id = String(Date.now());
  try {
    const rows = JSON.parse(localStorage.getItem(CONV_KEY) ?? "[]") as ConvRow[];
    rows.unshift({ id, title });
    localStorage.setItem(CONV_KEY, JSON.stringify(rows));
  } catch {
    // abaikan
  }
  return id;
}

function SkeletonUserBertanya() {
  return (
    <div aria-hidden="true" className="flex justify-end" data-testid="skeleton-user">
      <div className="w-full max-w-md rounded-2xl rounded-br-sm border border-border bg-muted/40 px-4 py-3.5">
        <div className="flex flex-col gap-2.5">
          <span className="block h-3 w-3/4 animate-pulse rounded bg-muted" />
          <span className="block h-3 w-1/2 animate-pulse rounded bg-muted" />
        </div>
      </div>
    </div>
  );
}

function SkeletonAiMenjawab() {
  return (
    <div aria-hidden="true" className="flex items-start gap-3.5" data-testid="skeleton-ai">
      <div className="mt-0.5 size-8 shrink-0 animate-pulse rounded-full border border-border bg-muted/40" />
      <div className="flex min-w-0 flex-1 flex-col gap-3.5">
        <div className="flex max-w-xl flex-col gap-2.5 rounded-2xl rounded-tl-sm border border-border bg-card px-4 py-3.5 shadow-xs">
          <span className="block h-3 w-5/6 animate-pulse rounded bg-muted" />
          <span className="block h-3 w-full animate-pulse rounded bg-muted" />
          <span className="block h-3 w-2/3 animate-pulse rounded bg-muted" />
        </div>
      </div>
    </div>
  );
}

function SkeletonRiwayatChat() {
  return (
    <div aria-label="Memuat riwayat chat" aria-live="polite" className="flex flex-col gap-7" role="status">
      <span className="sr-only">Memuat riwayat chat...</span>
      {[0, 1].map((baris) => (
        <div className="flex flex-col gap-7" key={baris}>
          <SkeletonUserBertanya />
          <SkeletonAiMenjawab />
        </div>
      ))}
    </div>
  );
}

export function ChatHome({ onKirim, resetToken, conversationId = null, onConversationCreated, guest = false, onLogin, session = null }: ChatHomeProps) {
  const [teks, setTeks] = useState("");
  const [mengirim, setMengirim] = useState(false);
  const [model, setModel] = useState("");
  const [daftarModel, setDaftarModel] = useState<string[]>([]);
  const [tampilkanThinking, setTampilkanThinking] = useState(true);
  const [konteks, setKonteks] = useState({ tokens: 0, limit: 128000 });
  const [turns, setTurns] = useState<Turn[]>([]);
  const [lampiranTerbuka, setLampiranTerbuka] = useState(false);
  const [daftarDatabase, setDaftarDatabase] = useState<string[]>([]);
  const [databaseTerpilih, setDatabaseTerpilih] = useState<string[]>([]);
  const [memuatDatabase, setMemuatDatabase] = useState(false);
  const [memuatRiwayat, setMemuatRiwayat] = useState(conversationId != null && !guest);
  const nextId = useRef(1);
  const inputRef = useRef<HTMLInputElement>(null);
  const threadRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const ikutiBawahRef = useRef(true);
  const resetAwal = useRef(true);
  const convBaruRef = useRef<string | null>(null);

  function resetChat() {
    setTurns([]);
    setTeks("");
    setDatabaseTerpilih([]);
    setLampiranTerbuka(false);
    setMemuatRiwayat(false);
    inputRef.current?.focus();
  }

  useEffect(() => {
    if (resetAwal.current) {
      resetAwal.current = false;
      return;
    }
    resetChat();
  }, [resetToken]);

  const convAktif = conversationId && !guest ? conversationId : null;
  useEffect(() => {
    if (convAktif == null) {
      setMemuatRiwayat(false);
      return;
    }
    // percakapan yang baru dibuat dari kirim pesan sudah punya giliran berjalan; jangan timpa riwayat
    if (convBaruRef.current === convAktif) {
      convBaruRef.current = null;
      setMemuatRiwayat(false);
      return;
    }
    let batal = false;
    setMemuatRiwayat(true);
    void muatRiwayatChat(convAktif, session)
      .then((rows) => {
        if (batal) return;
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
              convId: convAktif ?? undefined,
            });
            if (next) i++;
          }
        }
        setTurns(hasil);
        nextId.current = id;
        setMemuatRiwayat(false);
      })
      .catch(() => {
        if (batal) return;
        setTurns([]);
        setMemuatRiwayat(false);
      });
    return () => {
      batal = true;
    };
  }, [convAktif, guest, session]);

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
    setLampiranTerbuka(false);
    setDatabaseTerpilih([]);
    setMengirim(true);
    setTeks("");
    const id = nextId.current++;
    setTurns((prev) => [...prev, { id, userText: bersih, reply: "", steps: [], selesai: false }]);
    onKirim?.(bersih, "agen");

    const { folders, files } = await ambilSumber();
    let convId = convAktif;
    if (convId == null) {
      const judul = bersih.length > 42 ? `${bersih.slice(0, 42)}â€¦` : bersih;
      convId = await buatPercakapan(judul, session);
      convBaruRef.current = convId;
      onConversationCreated?.(convId, judul);
    }
    void simpanChat(convId, "user", bersih, "", session);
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
        files,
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
        await simpanChat(convId, "assistant", balasan, metadata, session);
      }
    } catch (err) {
      const aborted = err instanceof DOMException && err.name === "AbortError";
      const pesan = timedOut ? "Waktu habis â€“ proses dihentikan otomatis." : aborted ? "Proses dihentikan oleh pengguna." : `Gagal memproses permintaan: ${err instanceof Error ? err.message : "kesalahan tidak diketahui"}`;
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

  async function bukaLampiran() {
    if (guest) return;
    if (lampiranTerbuka) {
      setLampiranTerbuka(false);
      return;
    }
    setLampiranTerbuka(true);
    setMemuatDatabase(true);
    try {
      const { names } = await ambilSumber();
      setDaftarDatabase(names);
    } catch {
      setDaftarDatabase([]);
    } finally {
      setMemuatDatabase(false);
    }
  }

  function tambahDatabase(nama: string) {
    setDatabaseTerpilih((prev) => (prev.includes(nama) ? prev : [...prev, nama]));
    setLampiranTerbuka(false);
    inputRef.current?.focus();
  }

  function hapusDatabase(nama: string) {
    setDatabaseTerpilih((prev) => prev.filter((item) => item !== nama));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (guest) return;
    if (!teks.trim() && databaseTerpilih.length === 0) return;
    const pesan = databaseTerpilih.length > 0
      ? `${databaseTerpilih.map((nama) => `/${nama}`).join(" ")} ${teks.trim()}`.trim()
      : teks;
    void kirimPesan(pesan);
  }

  const kosong = turns.length === 0 && !memuatRiwayat;
  const modelItems = daftarModel.map((m) => ({ label: m, value: m }));
  const selectedModel =
    modelItems.find((item) => item.value === model) ??
    modelItems[0] ?? { label: "Belum ada model", value: "" };

  return (
    <div className="flex h-full min-h-0 w-full min-w-0 flex-col overflow-hidden">
      {/* Hanya area ini yang di-scroll, jadi kotak chat selalu diam di bawah */}
      <div
        className="flex min-h-0 min-w-0 flex-1 flex-col overflow-x-hidden overflow-y-auto overscroll-contain"
        id="chat-thread"
        onScroll={(e) => {
          const el = e.currentTarget;
          ikutiBawahRef.current = el.scrollHeight - el.scrollTop - el.clientHeight <= 80;
        }}
        ref={threadRef}
      >
        <div className={cn("mx-auto flex w-full flex-1 flex-col gap-5 px-4 py-6 sm:px-6", guest ? "max-w-3xl py-8" : "max-w-4xl")}>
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
          ) : memuatRiwayat ? (
            <SkeletonRiwayatChat />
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
          {!memuatRiwayat && turns.map((turn) => (
            <ChatTurn
              key={turn.id}
              onFeedback={(turnId, konten, feedback, convId) => {
                setTurns((prev) =>
                  prev.map((t) =>
                    t.id === turnId ? { ...t, feedback: feedback || undefined } : t,
                  ),
                );
                if (convId != null) void simpanFeedback(convId, konten, feedback, session);
              }}
              onRetry={(teksUlang) => void kirimPesan(teksUlang)}
              onSetuju={(turnId) => setTurns((prev) => prev.map((t) => (t.id === turnId ? { ...t, actionLabel: "Dikonfirmasi" } : t)))}
              tampilkanThinking={tampilkanThinking}
              turn={turn}
            />
          ))}
        </div>
      </div>

      <footer className={cn("mx-auto w-full max-w-4xl shrink-0 px-4 pb-3 sm:px-6", guest && "opacity-60")}>
        <form className="rounded border-2 border-slate-900 bg-card px-2 py-1.5 shadow-[2px_2px_0_#0f172a] focus-within:border-blue-600 dark:border-slate-400 dark:shadow-[2px_2px_0_#94a3b8] dark:focus-within:border-blue-400" id="composer-form" onSubmit={submit}>
          <label className="sr-only" htmlFor="chat-input">
            Tulis pertanyaan tentang data usaha Anda
          </label>
          <input autoComplete="off" className="h-9 w-full border-0 bg-transparent px-2 font-sans text-sm text-foreground placeholder:text-muted-foreground focus:ring-0 focus:outline-none" disabled={guest} id="chat-input" onChange={(e) => setTeks(e.target.value)} placeholder={guest ? "Masuk untuk mulai bertanya..." : "Tanya tentang penjualan atau stok..."} ref={inputRef} type="text" value={teks} />
          {databaseTerpilih.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5 px-2 pb-1.5">
              {databaseTerpilih.map((nama) => (
                <span
                  className="inline-flex max-w-full items-center gap-1 rounded-md border border-blue-600/30 bg-blue-50 px-2 py-0.5 font-label text-[11px] text-blue-700 dark:border-blue-400/30 dark:bg-blue-950/60 dark:text-blue-200"
                  key={nama}
                >
                  <PaperclipIcon className="size-3 shrink-0" />
                  <span className="truncate">/{nama}</span>
                  <button
                    aria-label={`Hapus /${nama}`}
                    className="cursor-pointer rounded p-0.5 hover:bg-blue-600/10"
                    onClick={() => hapusDatabase(nama)}
                    title={`Hapus /${nama}`}
                    type="button"
                  >
                    <XIcon className="size-3" />
                  </button>
                </span>
              ))}
            </div>
          ) : null}
          <div className="relative flex items-center gap-2">
            <button
              aria-controls="database-tersedia"
              aria-expanded={lampiranTerbuka}
              aria-label="Lampirkan file"
              className={cn("flex size-7 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground disabled:pointer-events-none", (lampiranTerbuka || databaseTerpilih.length > 0) && "bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-200")}
              disabled={guest}
              onClick={() => void bukaLampiran()}
              title="Lampirkan file"
              type="button"
            >
              <PaperclipIcon className="size-4" />
            </button>
            {lampiranTerbuka ? (
              <div
                aria-label="Database tersedia"
                className="absolute bottom-full left-0 z-20 mb-2 w-64 rounded border-2 border-slate-900 bg-card p-2 shadow-[2px_2px_0_#0f172a] dark:border-slate-400 dark:shadow-[2px_2px_0_#94a3b8]"
                id="database-tersedia"
                role="region"
              >
                <p className="px-1 pb-1.5 font-label text-[11px] font-medium text-muted-foreground">Database tersedia</p>
                {memuatDatabase ? (
                  <p className="px-1 py-2 font-sans text-xs text-muted-foreground">Memuat database...</p>
                ) : daftarDatabase.length > 0 ? (
                  <ul className="max-h-48 space-y-0.5 overflow-y-auto">
                    {daftarDatabase.map((nama) => (
                      <li key={nama}>
                        <button
                          className="flex w-full cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-left font-label text-xs text-foreground hover:bg-muted"
                          onClick={() => tambahDatabase(nama)}
                          title={`Tambahkan /${nama} sebagai konteks`}
                          type="button"
                        >
                          <span className="truncate">/{nama}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="px-1 py-2 font-sans text-xs leading-relaxed text-muted-foreground">
                    Belum ada database. Tambahkan folder atau file di menu Folder &amp; Database.
                  </p>
                )}
              </div>
            ) : null}
            <Select
              disabled={guest}
              items={modelItems}
              onValueChange={(next) => {
                if (next) setModel(next.value);
              }}
              value={selectedModel}
            >
              <SelectTrigger aria-label="Pilih model AI" className="w-60 min-w-0 rounded data-[size=sm]:rounded" size="sm">
                <SelectValue>{(item: { label: string; value: string }) => <span className="font-label text-xs tabular-nums">{item.label}</span>}</SelectValue>
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false} className="w-auto min-w-60 rounded">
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
              <ButtonPrimary aria-label="Kirim" className="ml-auto size-8 shrink-0 px-0 py-0 sm:ml-0" disabled={guest || (!teks.trim() && databaseTerpilih.length === 0)} id="btn-send" title="Kirim" type="submit">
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
  onConversationCreated?: (id: string, title: string) => void;
  guest?: boolean;
  onLogin?: () => void;
  session?: ApiSession | null;
}
