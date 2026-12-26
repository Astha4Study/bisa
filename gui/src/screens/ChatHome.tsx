import { ArrowUpIcon, MicIcon, PlusIcon, SparklesIcon } from 'lucide-react';
import { useState } from 'react';
import { Textarea } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export type ModeChat = 'chat' | 'agen';

export interface Pesan {
  peran: 'user' | 'agent';
  teks: string;
}

export function balasanAgen(teks: string, mode: ModeChat): string {
  const awalan = mode === 'agen' ? 'Mode Agen' : 'Mode Chat';
  return `Saya sudah menerima instruksi "${teks}". ${awalan} aktif — agen akan memeriksa data lokal yang diizinkan dan meminta persetujuan lewat Approval Gate bila aksi berisiko.`;
}

const saran = [
  'Audit faktur jatuh tempo minggu ini',
  'Cek anomali penjualan hari ini',
  'Draf PO restock daging sapi',
];

interface ChatHomeProps {
  pesan?: Pesan[];
  onKirim?: (teks: string, mode: ModeChat) => void;
}

export function ChatHome({ pesan, onKirim }: ChatHomeProps) {
  const [mode, setMode] = useState<ModeChat>('chat');
  const [teks, setTeks] = useState('');
  const [lokal, setLokal] = useState<Pesan[]>([]);

  const daftar = pesan ?? lokal;
  const kosong = daftar.length === 0;

  function kirim(next: string) {
    const bersih = next.trim();
    if (!bersih) return;
    if (pesan === undefined) {
      setLokal((prev) => [
        ...prev,
        { peran: 'user', teks: bersih },
        { peran: 'agent', teks: balasanAgen(bersih, mode) },
      ]);
    }
    onKirim?.(bersih, mode);
    setTeks('');
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    kirim(teks);
  }

  const form = (
    <form
      className="w-full max-w-2xl rounded-2xl border bg-card p-3 shadow-sm"
      onSubmit={submit}
    >
      <label className="sr-only" htmlFor="bisa-chat-input">
        Tulis pesan
      </label>
      <Textarea
        className="min-h-[68px] resize-none border-0 bg-transparent px-1 shadow-none focus-visible:ring-0"
        id="bisa-chat-input"
        onChange={(e) => setTeks(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            kirim(teks);
          }
        }}
        placeholder="Tanya apa saja tentang usaha Anda…"
        value={teks}
      />
      <div className="mt-1 flex items-center gap-1.5">
        <button
          aria-label="Tambah lampiran"
          className="flex size-8 items-center justify-center rounded-full border text-muted-foreground transition hover:bg-muted hover:text-foreground"
          type="button"
        >
          <PlusIcon className="size-4" />
        </button>

        <div className="inline-flex rounded-lg bg-muted p-0.5">
          {(['chat', 'agen'] as const).map((opsi) => (
            <button
              aria-pressed={mode === opsi}
              className={cn(
                'rounded-md px-3 py-1 font-sans text-xs transition',
                mode === opsi
                  ? 'bg-card font-semibold text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground',
              )}
              key={opsi}
              onClick={() => setMode(opsi)}
              type="button"
            >
              {opsi === 'chat' ? 'Chat' : 'Agen'}
            </button>
          ))}
        </div>

        <span className="ml-auto font-label text-xs text-muted-foreground">
          BISA Agent 1.0
        </span>

        <button
          aria-label="Mode suara"
          className="flex size-8 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground"
          type="button"
        >
          <MicIcon className="size-4" />
        </button>

        <button
          aria-label="Kirim pesan"
          className="flex size-8 items-center justify-center rounded-full bg-blue-600 text-white transition hover:bg-blue-700 disabled:opacity-40"
          disabled={!teks.trim()}
          type="submit"
        >
          <ArrowUpIcon className="size-4" />
        </button>
      </div>
    </form>
  );

  if (kosong) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-6 px-6 py-10">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="flex size-12 items-center justify-center rounded-full border bg-card shadow-sm">
            <SparklesIcon className="size-5 text-blue-600" />
          </span>
          <h1 className="font-title text-3xl font-semibold tracking-tight text-foreground">
            Ada yang bisa BISA bantu?
          </h1>
          <p className="max-w-md font-sans text-sm text-muted-foreground">
            Tanya soal penjualan, stok, tagihan, atau minta agen menjalankan
            tugas operasional usaha Anda.
          </p>
        </div>

        {form}

        <div className="flex w-full max-w-2xl flex-wrap items-center justify-center gap-2">
          {saran.map((item) => (
            <button
              className="rounded-full border bg-card px-3 py-1.5 font-sans text-xs text-muted-foreground transition hover:bg-muted hover:text-foreground"
              key={item}
              onClick={() => kirim(item)}
              type="button"
            >
              {item}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex h-full w-full max-w-3xl flex-col px-6 py-6">
      <div className="flex flex-1 flex-col gap-3 overflow-y-auto pb-4">
        {daftar.map((item, index) => (
          <div
            className={cn(
              'max-w-[85%] rounded-xl border px-4 py-2.5 font-sans text-sm whitespace-pre-wrap',
              item.peran === 'user'
                ? 'self-end border-blue-200 bg-blue-600 text-white dark:border-blue-700'
                : 'self-start bg-card text-foreground',
            )}
            key={`${index}-${item.peran}`}
          >
            {item.teks}
          </div>
        ))}
      </div>
      <div className="flex justify-center">{form}</div>
    </div>
  );
}
