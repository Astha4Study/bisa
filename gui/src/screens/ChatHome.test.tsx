import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ChatHome } from './ChatHome';

let sseEvents: string[] = [];

function mockFetch() {
  return vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes('/api/v1/chat/stream')) {
      return new Response(
        sseEvents.map((e) => `data: ${e}\n\n`).join(''),
        { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
      );
    }
    return new Response(JSON.stringify({ success: false }), { status: 404 });
  });
}

describe('ChatHome k3', () => {
  beforeEach(() => {
    sseEvents = [
      '{"type":"delta","content":"balasan dari model"}',
      '{"type":"done","content":"balasan dari model","tools_called":[]}',
    ];
    vi.stubGlobal('fetch', mockFetch());
    localStorage.removeItem('bisa.local.sources');
    localStorage.removeItem('bisa.chat.history');
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.removeItem('bisa.local.sources');
  });

  it('menampilkan header, composer, dan chip sesuai k3', () => {
    render(<ChatHome />);
    expect(screen.getByRole('heading', { name: /ada yang bisa dibantu/i })).toBeInTheDocument();
    expect(screen.queryByText('BISA Chat')).not.toBeInTheDocument();
    expect(
      screen.getByPlaceholderText('Tanya tentang penjualan atau stok...'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Pilih model AI')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /ringkas omzet penjualan\.csv/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /cek stok menipis/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /bandingkan 2 file penjualan/i })).toBeInTheDocument();
  });

  it('mengirim pesan, menampilkan balasan, dan tombol kirim kembali', async () => {
    const user = userEvent.setup();
    render(<ChatHome />);
    await user.type(
      screen.getByPlaceholderText('Tanya tentang penjualan atau stok...'),
      'halo',
    );
    await user.click(screen.getByRole('button', { name: /^kirim$/i }));
    expect(await screen.findByText('balasan dari model')).toBeInTheDocument();
    expect(screen.getByText('Selesai')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^kirim$/i })).toBeInTheDocument();
  });

  it('menampilkan trace tool dan daftar file human-readable dari list_files', async () => {
    sseEvents = [
      '{"type":"agent_status","id":"c1","agent":"Pengumpul Data","tool":"list_files","tujuan":"folder_sumber/","status":"berjalan"}',
      '{"type":"agent_status","id":"c1","agent":"Pengumpul Data","tool":"list_files","tujuan":"folder_sumber/","status":"selesai","hasil":"[{\\"name\\":\\"penjualan.csv\\",\\"size\\":52731,\\"mod_time\\":\\"2026-12-27T18:57:08+07:00\\"},{\\"name\\":\\"produk_stok.csv\\",\\"size\\":1078,\\"mod_time\\":\\"2026-12-27T18:57:05+07:00\\"}]"}',
      '{"type":"done","content":"Tersedia 2 file.","tools_called":["list_files"]}',
    ];
    const user = userEvent.setup();
    render(<ChatHome />);
    await user.type(
      screen.getByPlaceholderText('Tanya tentang penjualan atau stok...'),
      'file apa saja?',
    );
    await user.click(screen.getByRole('button', { name: /^kirim$/i }));
    expect(await screen.findByText(/Pengumpul Data • 1 tool call/)).toBeInTheDocument();
    expect(screen.getByText('penjualan.csv')).toBeInTheDocument();
    expect(screen.getByText('produk_stok.csv')).toBeInTheDocument();
    expect(screen.getByText(/51,5 KB/)).toBeInTheDocument();
  });

  it('tombol Hentikan menghentikan request', async () => {
    let body: Record<string, unknown> | null = null;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.includes('/api/v1/chat/models')) return new Response('{}', { status: 200 });
        body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
        return new Promise<Response>((_, reject) => {
          init?.signal?.addEventListener('abort', () =>
            reject(new DOMException('aborted', 'AbortError')),
          );
        });
      }),
    );
    const user = userEvent.setup();
    render(<ChatHome />);
    await user.type(
      screen.getByPlaceholderText('Tanya tentang penjualan atau stok...'),
      'halo',
    );
    await user.click(screen.getByRole('button', { name: /^kirim$/i }));
    const stop = await screen.findByRole('button', { name: /hentikan/i });
    await user.click(stop);
    expect(await screen.findByText('Proses dihentikan oleh pengguna.')).toBeInTheDocument();
    expect(body).not.toBeNull();
  });

  it('menampilkan error dan tombol Coba lagi', async () => {
    sseEvents = ['{"type":"error","message":"upstream mati"}'];
    const user = userEvent.setup();
    render(<ChatHome />);
    await user.type(
      screen.getByPlaceholderText('Tanya tentang penjualan atau stok...'),
      'halo',
    );
    await user.click(screen.getByRole('button', { name: /^kirim$/i }));
    expect(await screen.findByText(/upstream mati/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /coba lagi/i })).toBeInTheDocument();
  });

  it('mengirim folders sumber terpilih', async () => {
    localStorage.setItem(
      'bisa.local.sources',
      JSON.stringify([{ id: 1, folder: 'C:/data/toko', file_name: 'a.csv', file_path: 'C:/data/toko/a.csv', enabled: true }]),
    );
    let body: Record<string, unknown> | null = null;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.includes('/api/v1/chat/stream')) {
          body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
          return new Response('data: {"type":"done","content":"ok","tools_called":[]}\n\n', { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
        }
        return new Response('{}', { status: 404 });
      }),
    );
    const user = userEvent.setup();
    render(<ChatHome />);
    await user.type(
      screen.getByPlaceholderText('Tanya tentang penjualan atau stok...'),
      'halo',
    );
    await user.click(screen.getByRole('button', { name: /^kirim$/i }));
    expect(await screen.findByText('ok')).toBeInTheDocument();
    expect((body as Record<string, unknown> | null)?.folders).toEqual(['C:/data/toko']);
  });

  it('tamu melihat prompt login di tengah chat dan composer nonaktif', async () => {
    const onLogin = vi.fn();
    const user = userEvent.setup();
    render(<ChatHome guest onLogin={onLogin} />);
    expect(
      screen.getByRole('heading', { name: /login untuk menghubungkan chat/i }),
    ).toBeInTheDocument();
    expect(screen.getByText('Belum Terhubung ke Web')).toBeInTheDocument();
    expect(screen.getByText('Agen Utama')).toBeInTheDocument();
    expect(screen.getByText('2 Sub-Agent Paralel')).toBeInTheDocument();
    expect(screen.getByText('Approval Gate')).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText('Masuk untuk mulai bertanya...'),
    ).toBeDisabled();
    await user.click(screen.getByRole('button', { name: /login via web/i }));
    expect(onLogin).toHaveBeenCalled();
  });

  it('chip saran mengirim prompt ke API', async () => {
    const user = userEvent.setup();
    render(<ChatHome />);
    await user.click(screen.getByRole('button', { name: /ringkas omzet penjualan\.csv/i }));
    expect(await screen.findByText('balasan dari model')).toBeInTheDocument();
    expect(screen.getByText('Ringkas omzet dari penjualan.csv')).toBeInTheDocument();
  });

  it('tetap menampilkan giliran agen saat percakapan baru dibuat', async () => {
    let lepasStream: (() => void) | null = null;
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/api/v1/chat/stream')) {
          return new Promise<Response>((resolve) => {
            lepasStream = () =>
              resolve(
                new Response(
                  sseEvents.map((e) => `data: ${e}\n\n`).join(''),
                  { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
                ),
              );
          });
        }
        return Promise.resolve(
          new Response(JSON.stringify({ success: false }), { status: 404 }),
        );
      }),
    );
    function Harness() {
      const [conv, setConv] = useState<string | null>(null);
      return (
        <ChatHome
          conversationId={conv}
          onConversationCreated={(id) => setConv(String(id))}
        />
      );
    }
    const user = userEvent.setup();
    render(<Harness />);
    await user.type(
      screen.getByPlaceholderText('Tanya tentang penjualan atau stok...'),
      'halo',
    );
    await user.click(screen.getByRole('button', { name: /^kirim$/i }));
    expect(await screen.findByText('Memproses • 0 tool call')).toBeInTheDocument();
    await waitFor(() => expect(lepasStream).not.toBeNull());
    lepasStream!();
    expect(await screen.findByText('balasan dari model')).toBeInTheDocument();
  });
});

describe('ChatHome riwayat sqlite/localStorage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.removeItem('bisa.chat.1');
    localStorage.removeItem('bisa.chat.history');
  });

  it('memuat riwayat percakapan tersimpan saat halaman dibuka', async () => {
    localStorage.setItem(
      'bisa.chat.1',
      JSON.stringify([
        { role: 'user', content: 'halo lama' },
        { role: 'assistant', content: 'balasan lama' },
      ]),
    );
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 404 })));
    render(<ChatHome conversationId="1" />);
    expect(await screen.findByText('halo lama')).toBeInTheDocument();
    expect(await screen.findByText('balasan lama')).toBeInTheDocument();
  });

  it('resetToken membersihkan tampilan percakapan', async () => {
    localStorage.setItem(
      'bisa.chat.1',
      JSON.stringify([{ role: 'user', content: 'halo lama' }]),
    );
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 404 })));
    const { rerender } = render(<ChatHome conversationId="1" resetToken={0} />);
    expect(await screen.findByText('halo lama')).toBeInTheDocument();
    rerender(<ChatHome conversationId="1" resetToken={1} />);
    expect(screen.queryByText('halo lama')).not.toBeInTheDocument();
  });

  it('memuat daftar model dari gateway AI, bukan kenari-free', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/api/v1/chat/models')) {
          return new Response(
            JSON.stringify({
              success: true,
              data: { models: ['gpt-4o-mini'], default: 'gpt-4o-mini' },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        return new Response('{}', { status: 404 });
      }),
    );
    render(<ChatHome />);
    expect(await screen.findByText('gpt-4o-mini')).toBeInTheDocument();
    expect(screen.queryByText(/kenari-free/i)).not.toBeInTheDocument();
  });
});
