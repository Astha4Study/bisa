import {
  ArrowUpIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  CircleCheckIcon,
  PlusIcon,
  SparklesIcon,
  SquareIcon,
  TerminalIcon,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import avatarAgen from '@/assets/illustration/agent-owner.png';
import { Markdown } from '@/components/Markdown';
import { SelectBasic } from '@/components/ui/select-basic';
import { isTauriRuntime } from '@/lib/api';
import { chatModelsRequest, chatStreamRequest } from '@/lib/api';
import { cn } from '@/lib/utils';

export type ModeChat = 'chat' | 'agen';

interface Step {
  id: string;
  agent: string;
  tool?: string;
  tujuan: string;
  status: string;
  hasil?: string;
}

interface Turn {
  id: number;
  userText: string;
  reply: string;
  steps: Step[];
  selesai: boolean;
  error?: string;
  needsApproval?: boolean;
  actionLabel?: string;
}

interface FileItem {
  name: string;
  size?: number;
  mod_time?: string;
}

const CHIPS = [
  { label: 'Ringkas omzet penjualan.csv', prompt: 'Ringkas omzet dari penjualan.csv' },
  { label: 'Cek stok menipis', prompt: 'Cek item menipis di produk_stok.csv' },
  { label: 'Bandingkan 2 file penjualan', prompt: 'Bandingkan penjualan.csv dan penjualan_toko.xlsx' },
];

const pillEmerald =
  'font-label text-xs px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200';
const pillBlue =
  'font-label text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 dark:bg-blue-950/60 dark:text-blue-200';
const pillSlate =
  'font-label text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground border border-border';

function ambilSumber(): Promise<{ folders: string[]; count: number }> {
  return (async () => {
    try {
      if (isTauriRuntime()) {
        const { invoke } = await import('@tauri-apps/api/core');
        const rows = await invoke<{ folder: string }[]>('list_saved_sources');
        return {
          folders: Array.from(new Set(rows.map((r) => r.folder).filter(Boolean))),
          count: rows.length,
        };
      }
    } catch {
      // fallback localStorage
    }
    try {
      const raw = localStorage.getItem('bisa.local.sources');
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
  if (bytes == null) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1).replace('.', ',')} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
}

function formatTime(iso?: string) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} WIB`;
}

function TracePill({ steps }: { steps: Step[] }) {
  const [open, setOpen] = useState(false);
  const agentName = steps[0]?.agent || 'Pengumpul Data';
  return (
    <div className="overflow-hidden rounded-md border border-border bg-card">
      <button
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-muted/50"
        onClick={() => setOpen((v) => !v)}
        type="button"
      >
        <div className="flex min-w-0 items-center gap-2">
          <TerminalIcon className="size-4 shrink-0 text-blue-600" />
          <span className="truncate font-label text-xs text-foreground">
            {agentName} • {steps.length} tool call{steps.length > 1 ? 's' : ''}
          </span>
        </div>
        {open ? (
          <ChevronUpIcon className="size-4 shrink-0 text-muted-foreground" />
        ) : (
          <ChevronDownIcon className="size-4 shrink-0 text-muted-foreground" />
        )}
      </button>
      {open ? (
        <div className="flex flex-col gap-2 border-t border-border bg-muted/30 px-3.5 py-2.5">
          {steps.map((s) => (
            <div className="flex items-center justify-between gap-3" key={s.id}>
              <div className="flex min-w-0 items-center gap-2">
                {s.status === 'selesai' ? (
                  <CircleCheckIcon className="size-3.5 shrink-0 text-emerald-600" />
                ) : (
                  <span className="size-2 shrink-0 rounded-full bg-blue-600" />
                )}
                <span className="truncate font-label text-xs text-foreground">
                  {s.tool || s.agent}
                </span>
                <span className="truncate font-label text-xs text-muted-foreground">
                  {s.tujuan || 'folder_sumber/'}
                </span>
              </div>
              <span className="shrink-0 font-label text-xs text-muted-foreground tabular-nums">
                {s.status === 'selesai' ? 'Selesai' : s.status === 'gagal' ? 'Gagal' : 'Berjalan'}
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
    <div className="flex flex-col gap-3 rounded-lg rounded-tl-sm border border-border bg-card p-4 shadow-sm">
      <p className="font-sans text-[15px] leading-6 text-foreground">
        Tersedia <strong>{files.length} file</strong> di folder sumber Anda:
      </p>
      <div className="divide-y divide-border rounded-md border border-border bg-muted/30">
        {files.map((f) => (
          <div className="flex items-center justify-between gap-3 px-3.5 py-2.5" key={f.name}>
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="font-label text-xs font-medium text-blue-600">FILE</span>
              <span className="truncate font-label text-xs font-medium text-foreground">
                {f.name}
              </span>
            </div>
            <span className="shrink-0 font-label text-xs text-muted-foreground tabular-nums">
              {formatSize(f.size)}
              {f.mod_time ? ` • ${formatTime(f.mod_time)}` : ''}
            </span>
          </div>
        ))}
      </div>
      <p className="font-sans text-[15px] leading-6 text-muted-foreground">
        Semuanya siap dibaca. File mana yang ingin Anda periksa atau analisis?
      </p>
    </div>
  );
}

function TurnAgen({
  turn,
  tampilkanThinking,
  onSetuju,
  onRetry,
}: {
  turn: Turn;
  tampilkanThinking: boolean;
  onSetuju: (id: number) => void;
  onRetry: (teks: string) => void;
}) {
  const fileStep = turn.steps.find((s) => s.tool === 'list_files' && s.status === 'selesai');
  const files = parseListFiles(fileStep?.hasil);
  const menunggu = !turn.selesai && !turn.reply && !turn.error;
  const terkonfirmasi = turn.needsApproval && turn.actionLabel === 'Dikonfirmasi';

  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-card">
        <img alt="Agen Utama BISA" className="size-full object-cover" src={avatarAgen} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-label text-xs text-foreground">Agen Utama BISA</span>
          <span className={turn.selesai ? pillEmerald : pillBlue}>
            {menunggu ? `Memproses • ${turn.steps.length} tool call` : turn.selesai ? 'Selesai' : 'Memproses'}
          </span>
        </div>

        {turn.steps.length > 0 && tampilkanThinking ? <TracePill steps={turn.steps} /> : null}

        {menunggu ? (
          <div className="inline-flex items-center gap-2.5 self-start rounded-lg rounded-tl-sm border border-border bg-card px-4 py-3 shadow-sm">
            <span className="size-3.5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
            <span className="font-label text-xs text-muted-foreground tabular-nums">
              {turn.steps[turn.steps.length - 1]?.tool || 'agen'}
              {turn.steps[turn.steps.length - 1]?.tujuan
                ? ` — ${turn.steps[turn.steps.length - 1].tujuan}`
                : ' — Memproses...'}
            </span>
          </div>
        ) : null}

        {files.length > 0 ? <FileListCard files={files} /> : null}

        {turn.reply ? (
          <div className="flex flex-col gap-3 rounded-lg rounded-tl-sm border border-border bg-card p-4 shadow-sm">
            <div className="font-sans text-[15px] leading-6 text-foreground">
              <Markdown text={turn.reply} />
            </div>
            {turn.needsApproval ? (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  className={cn(
                    'inline-flex shrink-0 items-center gap-1.5 rounded-sm border px-3.5 py-2 transition-transform',
                    terkonfirmasi
                      ? 'border-emerald-500/40 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                      : 'border-2 border-foreground bg-blue-600 text-white shadow-[2px_2px_0_#0f172a] hover:translate-x-px hover:translate-y-px dark:shadow-[2px_2px_0_#93c5fd]',
                  )}
                  disabled={terkonfirmasi}
                  onClick={() => onSetuju(turn.id)}
                  type="button"
                >
                  <CircleCheckIcon className="size-4" />
                  <span className="whitespace-nowrap font-label text-xs font-medium">
                    {terkonfirmasi ? 'Dikonfirmasi' : turn.actionLabel || 'Setujui Draf Aksi'}
                  </span>
                </button>
                <span className="font-label text-xs text-muted-foreground">
                  {terkonfirmasi
                    ? 'Draf disetujui Owner'
                    : 'Draf menunggu persetujuan Owner (tidak dikirim otomatis)'}
                </span>
              </div>
            ) : null}
          </div>
        ) : null}

        {turn.error ? (
          <div className="flex flex-wrap items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 font-sans text-xs text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
            <span>{turn.error}</span>
            <button
              className="rounded-sm border border-red-300 bg-card px-2 py-1 font-label text-[11px] text-red-700 hover:bg-red-100 dark:border-red-700 dark:text-red-300"
              onClick={() => onRetry(turn.userText)}
              type="button"
            >
              Coba lagi
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

const CONV_KEY = 'bisa.conversations';

interface ChatRow {
  role: string;
  content: string;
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
      const { invoke } = await import('@tauri-apps/api/core');
      const rows = await invoke<ChatRow[]>('list_chat_messages', { conversationId: Number(id) });
      return rows.map((r) => ({ role: r.role, content: r.content }));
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

async function simpanChat(id: number | string, role: string, content: string) {
  if (!content.trim()) return;
  try {
    if (isTauriRuntime()) {
      const { invoke } = await import('@tauri-apps/api/core');
      await invoke('save_chat_message', { conversationId: Number(id), role, content });
      return;
    }
  } catch {
    // fallback
  }
  try {
    const rows = await muatRiwayatChat(id);
    rows.push({ role, content });
    localStorage.setItem(chatKey(id), JSON.stringify(rows));
  } catch {
    // abaikan
  }
}

async function buatPercakapan(title: string): Promise<number> {
  try {
    if (isTauriRuntime()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return await invoke<number>('create_conversation', { title });
    }
  } catch {
    // fallback
  }
  const id = Date.now();
  try {
    const rows = JSON.parse(localStorage.getItem(CONV_KEY) ?? '[]') as ConvRow[];
    rows.unshift({ id, title });
    localStorage.setItem(CONV_KEY, JSON.stringify(rows));
  } catch {
    // abaikan
  }
  return id;
}

export function ChatHome({
  onKirim,
  resetToken,
  conversationId = null,
  onConversationCreated,
}: ChatHomeProps) {
  const [teks, setTeks] = useState('');
  const [mengirim, setMengirim] = useState(false);
  const [model, setModel] = useState('kenari-free');
  const [daftarModel, setDaftarModel] = useState<string[]>(['kenari-free']);
  const [tampilkanThinking, setTampilkanThinking] = useState(true);
  const [konteks, setKonteks] = useState({ tokens: 0, limit: 128000 });
  const [turns, setTurns] = useState<Turn[]>([]);
  const nextId = useRef(1);
  const inputRef = useRef<HTMLInputElement>(null);
  const threadRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const resetAwal = useRef(true);

  function resetChat() {
    setTurns([]);
    setTeks('');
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
    if (convNum == null) return;
    void muatRiwayatChat(convNum).then((rows) => {
      const hasil: Turn[] = [];
      let id = 1;
      for (let i = 0; i < rows.length; i++) {
        if (rows[i].role === 'user') {
          const next = rows[i + 1]?.role === 'assistant' ? rows[i + 1].content : '';
          hasil.push({ id: id++, userText: rows[i].content, reply: next, steps: [], selesai: true });
          if (next) i++;
        }
      }
      setTurns(hasil);
      nextId.current = id;
    });
  }, [convNum]);

  useEffect(() => {
    chatModelsRequest()
      .then((res) => {
        if (res.models?.length) {
          setDaftarModel(res.models);
          if (res.default) setModel(res.default);
        }
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    const el = threadRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [turns]);

  async function kirimPesan(teksKirim: string) {
    const bersih = teksKirim.trim();
    if (!bersih || mengirim) return;
    setMengirim(true);
    setTeks('');
    const id = nextId.current++;
    setTurns((prev) => [
      ...prev,
      { id, userText: bersih, reply: '', steps: [], selesai: false },
    ]);
    onKirim?.(bersih, 'agen');

    const { folders } = await ambilSumber();
    let convId = convNum;
    if (convId == null) {
      const judul = bersih.length > 42 ? `${bersih.slice(0, 42)}�` : bersih;
      convId = await buatPercakapan(judul);
      onConversationCreated?.(convId, judul);
    }
    void simpanChat(convId, 'user', bersih);
    let balasan = '';
    let steps: Step[] = [];
    const perbarui = (patch: Partial<Turn>) => {
      setTurns((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
    };
    const controller = new AbortController();
    abortRef.current = controller;
    let timedOut = false;
    const watchdog = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 60000);

    try {
      const riwayat = turns.flatMap((t) => [
        { role: 'user' as const, content: t.userText },
        ...(t.reply ? [{ role: 'assistant' as const, content: t.reply }] : []),
      ]);
      await chatStreamRequest([...riwayat, { role: 'user', content: bersih }], {
        model,
        mode: 'agen',
        folders,
        signal: controller.signal,
        onEvent: (ev) => {
          if (ev.type === 'agent_status') {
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
                  tujuan: ev.tujuan ?? '',
                  status: ev.status,
                  hasil: ev.hasil,
                },
              ];
            }
            perbarui({ steps });
          } else if (ev.type === 'delta') {
            balasan += ev.content;
            perbarui({ reply: balasan });
          } else if (ev.type === 'done') {
            balasan = ev.content || balasan;
            perbarui({
              reply: balasan,
              selesai: true,
              needsApproval: ev.needs_approval ?? false,
              actionLabel: ev.action_label,
            });
            if (ev.context_tokens != null) {
              setKonteks({ tokens: ev.context_tokens, limit: ev.context_limit ?? 128000 });
            }
          } else if (ev.type === 'error') {
            perbarui({ error: ev.message, selesai: true });
          }
        },
      });
      perbarui({ selesai: true });
      if (balasan && convId != null) void simpanChat(convId, 'assistant', balasan);
    } catch (err) {
      const aborted = err instanceof DOMException && err.name === 'AbortError';
      const pesan = timedOut
        ? 'Waktu habis — proses dihentikan otomatis.'
        : aborted
          ? 'Proses dihentikan oleh pengguna.'
          : `Gagal memproses permintaan: ${err instanceof Error ? err.message : 'kesalahan tidak diketahui'}`;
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
    void kirimPesan(teks);
  }

  return (
    <div className={cn("mx-auto flex h-full w-full max-w-4xl flex-col", turns.length === 0 && "justify-center")}>
      <main className={cn("mx-auto flex min-h-0 w-full max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6", turns.length === 0 ? "flex-none justify-center" : "flex-1")}>
        <div
          className="flex flex-1 flex-col gap-5 overflow-y-auto"
          id="chat-thread"
          ref={threadRef}
        >
          {turns.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 py-10 text-center">
              <div className="flex size-12 items-center justify-center rounded-full border border-blue-600/25 bg-blue-50 shadow-sm dark:bg-blue-950/50">
                <SparklesIcon className="size-5 text-blue-600" />
              </div>
              <div className="flex max-w-lg flex-col items-center gap-2">
                <h1 className="font-title text-2xl font-semibold tracking-tight text-foreground">
                  Ada yang bisa dibantu hari ini?
                </h1>
                <p className="font-sans text-sm text-muted-foreground">
                  Tulis perintah untuk Agen Utama BISA. Sub-agent hanya berjalan jika Agen Utama memanggil tool.
                </p>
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
                tampilkanThinking={tampilkanThinking}
                onRetry={(teksUlang) => void kirimPesan(teksUlang)}
                onSetuju={(turnId) =>
                  setTurns((prev) =>
                    prev.map((t) =>
                      t.id === turnId ? { ...t, actionLabel: 'Dikonfirmasi' } : t,
                    ),
                  )
                }
                turn={turn}
              />
            </div>
          ))}
        </div>
      </main>

      <footer className={cn("z-30 border-t border-border bg-muted/40", turns.length > 0 && "sticky bottom-0")}>
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-2.5 px-4 py-3.5 sm:px-6">
          <form
            className="flex flex-col gap-2.5 rounded-lg border border-border bg-card p-3 shadow-sm focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-600/20"
            id="composer-form"
            onSubmit={submit}
          >
            <label className="sr-only" htmlFor="chat-input">
              Tulis pertanyaan tentang data usaha Anda
            </label>
            <input
              className="w-full border-0 bg-transparent p-1 font-sans text-[15px] text-foreground placeholder:text-muted-foreground focus:ring-0 focus:outline-none"
              id="chat-input"
              onChange={(e) => setTeks(e.target.value)}
              placeholder="Tanya apa saja tentang penjualan atau stok Anda..."
              ref={inputRef}
              type="text"
              value={teks}
            />
            <div className="flex items-center justify-between gap-3 border-t border-border/70 pt-1">
              <div className="flex items-center gap-2">
                <button
                  aria-label="Chat Baru"
                  className="inline-flex h-8 items-center gap-1 rounded-sm px-2 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  onClick={resetChat}
                  title="Chat Baru"
                  type="button"
                >
                  <PlusIcon className="size-3.5" />
                  <span className="font-label text-xs">Chat Baru</span>
                </button>
                <button
                  aria-label="Lampirkan file"
                  className="flex size-8 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  title="Lampirkan file"
                  type="button"
                >
                  <PlusIcon className="size-4" />
                </button>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-2.5 py-1 text-muted-foreground">
                  <span className="font-label text-xs">Mode Agen</span>
                </span>
                <span
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-2.5 py-1 font-label text-xs text-muted-foreground tabular-nums"
                  title="Pemakaian konteks"
                >
                  Konteks {(konteks.tokens / 1000).toFixed(1)}k / {(konteks.limit / 1000).toFixed(0)}k
                </span>
                <SelectBasic
                  aria-label="Pilih model AI"
                  className="w-auto"
                  onChange={(e) => setModel(e.target.value)}
                  selectClassName="h-8 rounded-full py-1 pr-7 pl-3 font-label text-xs"
                  value={model}
                >
                  {daftarModel.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </SelectBasic>
                <button
                  aria-pressed={tampilkanThinking}
                  className={cn(
                    'rounded-full border px-3 py-1 font-label text-xs font-medium transition-colors',
                    tampilkanThinking
                      ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-200'
                      : 'border-border bg-muted/50 text-muted-foreground',
                  )}
                  onClick={() => setTampilkanThinking((v) => !v)}
                  type="button"
                >
                  Thinking {tampilkanThinking ? 'ON' : 'OFF'}
                </button>
              </div>
              <div className="flex items-center">
                {mengirim ? (
                  <button
                    className="inline-flex items-center gap-1.5 rounded-sm border-2 border-slate-900 bg-red-600 px-3.5 py-1.5 text-white shadow-[2px_2px_0_#0f172a] transition-transform hover:translate-x-px hover:translate-y-px dark:border-red-300"
                    id="btn-stop"
                    onClick={() => abortRef.current?.abort()}
                    type="button"
                  >
                    <SquareIcon className="size-3.5" />
                    <span className="font-label text-xs">Hentikan</span>
                  </button>
                ) : (
                  <button
                    className="inline-flex items-center gap-1.5 rounded-sm border-2 border-slate-900 bg-blue-600 px-4 py-1.5 text-white shadow-[2px_2px_0_#0f172a] transition-transform hover:translate-x-px hover:translate-y-px dark:border-blue-300"
                    id="btn-send"
                    type="submit"
                  >
                    <span className="font-label text-xs">Kirim</span>
                    <ArrowUpIcon className="size-4" />
                  </button>
                )}
              </div>
            </div>
          </form>

          <div className="flex flex-wrap items-center gap-2">
            {CHIPS.map((chip) => (
              <button
                className="quick-chip rounded-full border border-border bg-card px-3 py-1 transition-colors hover:border-blue-600 hover:bg-blue-50 hover:text-blue-800 dark:hover:bg-blue-950/50"
                key={chip.label}
                onClick={() => void kirimPesan(chip.prompt)}
                type="button"
              >
                <span className="font-label text-xs">{chip.label}</span>
              </button>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}

interface ChatHomeProps {
  onKirim?: (teks: string, mode: ModeChat) => void;
  resetToken?: number;
  conversationId?: string | null;
  onConversationCreated?: (id: number, title: string) => void;
}
