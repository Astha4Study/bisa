import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ChatHome } from './ChatHome';

const tauriMocks = vi.hoisted(() => ({ invoke: vi.fn() }));
vi.mock('@tauri-apps/api/core', () => ({ invoke: tauriMocks.invoke }));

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
    tauriMocks.invoke.mockReset();
    delete (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__;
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

  it('panel sub-agent terbuka saat stream berjalan dan otomatis terlipat setelah selesai', async () => {
    const encoder = new TextEncoder();
    let controller!: ReadableStreamDefaultController<Uint8Array>;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/api/v1/chat/stream')) {
          return new Response(
            new ReadableStream<Uint8Array>({
              start(c) {
                controller = c;
              },
            }),
            { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
          );
        }
        return new Response('{}', { status: 404 });
      }),
    );
    const user = userEvent.setup();
    render(<ChatHome />);
    await user.type(
      screen.getByPlaceholderText('Tanya tentang penjualan atau stok...'),
      'cek utang',
    );
    await user.click(screen.getByRole('button', { name: /^kirim$/i }));

    controller.enqueue(
      encoder.encode(
        'data: {"type":"agent_status","id":"c1","agent":"Pemindai File","tool":"list_files","status":"berjalan"}\n\n',
      ),
    );
    const toggle = await screen.findByRole('button', { name: /1 Sub-Agent bekerja…/ });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('list_files')).toBeInTheDocument();
    expect(screen.getByText('Berjalan')).toBeInTheDocument();

    controller.enqueue(
      encoder.encode(
        'data: {"type":"agent_status","id":"c1","agent":"Pemindai File","tool":"list_files","status":"selesai"}\n\n' +
          'data: {"type":"done","content":"Selesai cek utang.","tools_called":["list_files"]}\n\n',
      ),
    );
    controller.close();
    expect(await screen.findByText('Selesai cek utang.')).toBeInTheDocument();
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: /1 Sub-Agent selesai dalam \d+,\d dtk/ }),
      ).toHaveAttribute('aria-expanded', 'false'),
    );
    expect(screen.queryByText('list_files')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /1 Sub-Agent selesai dalam \d+,\d dtk/ }));
    expect(screen.getByText('list_files')).toBeInTheDocument();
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
    expect(await screen.findByRole('button', { name: /1 Sub-Agent selesai dalam \d+,\d dtk/ })).toBeInTheDocument();
    expect(screen.getByText('penjualan.csv')).toBeInTheDocument();
    expect(screen.getByText('produk_stok.csv')).toBeInTheDocument();
    expect(screen.getByText(/51,5 KB/)).toBeInTheDocument();
  });

  it('menampilkan kartu WhatsApp dari event done', async () => {
    sseEvents = [
      JSON.stringify({
        type: 'done',
        content: 'Draf WhatsApp siap.',
        tools_called: ['whatsapp_drafts'],
        whatsapp: {
          status: 'ok',
          file: 'piutang.csv',
          total: 1,
          shown: 1,
          total_amount: 850000,
          rows: [
            {
              nama: 'Ibu Sari',
              nomor: '6281234567890',
              referensi: 'INV-204',
              pesan: 'Halo Ibu Sari, tagihan belum dibayar.',
              url: 'https://wa.me/6281234567890?text=Halo%20Ibu%20Sari%2C%20tagihan%20belum%20dibayar.',
            },
          ],
        },
      }),
    ];
    const user = userEvent.setup();
    render(<ChatHome />);
    await user.type(
      screen.getByPlaceholderText('Tanya tentang penjualan atau stok...'),
      'kirim whatsapp ke ibu sari',
    );
    await user.click(screen.getByRole('button', { name: /^kirim$/i }));
    expect(await screen.findByText('Persetujuan Kirim WhatsApp')).toBeInTheDocument();
    expect(screen.getAllByText('Ibu Sari').length).toBeGreaterThan(0);
    expect(screen.getByText('1 Pelanggan • Total Rp 850.000')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /setujui & kirim \(1\)/i })).toHaveAttribute(
      'href',
      'https://wa.me/6281234567890?text=Halo%20Ibu%20Sari%2C%20tagihan%20belum%20dibayar.',
    );
  });

  it('tidak menampilkan kartu daftar file saat list_files hanya dipakai sebelum analisis lain', async () => {
    sseEvents = [
      '{"type":"agent_status","id":"c1","agent":"Pemindai File","tool":"list_files","tujuan":"folder_sumber/","status":"selesai","hasil":"[{\\"name\\":\\"Catatan_Utang_2027_isi.xlsx\\",\\"size\\":10700}]"}',
      '{"type":"agent_status","id":"c2","agent":"Analis Data","tool":"aggregate_data","status":"selesai"}',
      '{"type":"done","content":"Siti adalah yang utangnya paling banyak.","tools_called":["list_files","aggregate_data"]}',
    ];
    const user = userEvent.setup();
    render(<ChatHome />);
    await user.type(
      screen.getByPlaceholderText('Tanya tentang penjualan atau stok...'),
      'yang utang paling banyak siapa',
    );
    await user.click(screen.getByRole('button', { name: /^kirim$/i }));
    expect(await screen.findByText(/Siti adalah yang utangnya paling banyak/)).toBeInTheDocument();
    expect(screen.queryByText('Tersedia 1 file')).not.toBeInTheDocument();
    expect(screen.queryByText(/Semuanya siap dibaca/)).not.toBeInTheDocument();
  });

  it('menampilkan ringkasan sub-agent selesai beserta durasi', async () => {
    sseEvents = [
      '{"type":"agent_status","id":"c1","agent":"Pengumpul Data","tool":"read_rows","status":"selesai"}',
      '{"type":"agent_status","id":"c2","agent":"Penyusun Aksi","tool":"susun_aksi","status":"selesai"}',
      '{"type":"done","content":"Selesai menganalisis.","tools_called":["read_rows","susun_aksi"]}',
    ];
    const user = userEvent.setup();
    render(<ChatHome />);
    await user.type(
      screen.getByPlaceholderText('Tanya tentang penjualan atau stok...'),
      'cek faktur',
    );
    await user.click(screen.getByRole('button', { name: /^kirim$/i }));
    expect(await screen.findByText(/2 Sub-Agent selesai dalam \d+,\d dtk/)).toBeInTheDocument();
  });

  it('tombol salin, ulangi, suka, dan tidak suka berfungsi', async () => {
    const tulis = vi.fn().mockResolvedValue(undefined);
    const bodyStream: unknown[] = [];
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes('/api/v1/chat/stream')) {
        bodyStream.push(JSON.parse(String(init?.body ?? '{}')));
        return new Response(
          'data: {"type":"delta","content":"balasan dari model"}\n\n' +
            'data: {"type":"done","content":"balasan dari model","tools_called":[]}\n\n',
          { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
        );
      }
      return new Response('{}', { status: 404 });
    });
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: tulis },
      configurable: true,
    });
    render(<ChatHome />);
    await user.type(
      screen.getByPlaceholderText('Tanya tentang penjualan atau stok...'),
      'halo',
    );
    await user.click(screen.getByRole('button', { name: /^kirim$/i }));
    expect(await screen.findByText('balasan dari model')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /salin/i }));
    expect(tulis).toHaveBeenCalledWith('balasan dari model');
    expect(screen.getByText(/tersalin/i)).toBeInTheDocument();

    const suka = screen.getByRole('button', { name: /^suka$/i });
    const tidakSuka = screen.getByRole('button', { name: /tidak suka/i });
    await user.click(suka);
    expect(suka).toHaveAttribute('aria-pressed', 'true');
    await user.click(tidakSuka);
    expect(tidakSuka).toHaveAttribute('aria-pressed', 'true');
    expect(suka).toHaveAttribute('aria-pressed', 'false');

    await user.click(screen.getByRole('button', { name: /ulangi/i }));
    await waitFor(() => expect(bodyStream).toHaveLength(2));
    const body = bodyStream[1] as { messages?: { content: string }[] };
    expect(body.messages?.[body.messages.length - 1]?.content).toBe('halo');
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

  it('tombol peniti menampilkan database tersedia dan menambahkan badge konteks', async () => {
    localStorage.setItem(
      'bisa.local.sources',
      JSON.stringify([
        {
          id: 1,
          folder: 'C:/data/toko/',
          file_name: 'database_penjualan.xls',
          file_path: 'C:/data/toko/database_penjualan.xls',
          enabled: true,
        },
      ]),
    );
    let body: Record<string, unknown> | null = null;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.includes('/api/v1/chat/stream')) {
          body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
          return new Response(
            sseEvents.map((e) => `data: ${e}\n\n`).join(''),
            { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
          );
        }
        return new Response('{}', { status: 404 });
      }),
    );
    const user = userEvent.setup();
    render(<ChatHome />);
    const input = screen.getByPlaceholderText('Tanya tentang penjualan atau stok...');
    await user.click(screen.getByRole('button', { name: /lampirkan file/i }));
    expect(await screen.findByText('Database tersedia')).toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: '/database_penjualan.xls' }));
    expect(screen.getByText('/database_penjualan.xls')).toBeInTheDocument();
    expect(input).toHaveValue('');
    expect(screen.queryByText('Database tersedia')).not.toBeInTheDocument();

    await user.type(input, 'halo');
    await user.click(screen.getByRole('button', { name: /^kirim$/i }));
    expect(await screen.findByText('balasan dari model')).toBeInTheDocument();
    const messages = (body as Record<string, unknown> | null)?.messages as
      | Array<{ role: string; content: string }>
      | undefined;
    expect(messages?.at(-1)?.content).toBe('/database_penjualan.xls halo');
    expect(screen.queryByText('/database_penjualan.xls')).not.toBeInTheDocument();
  });

  it('tombol peniti menampilkan arahan bila belum ada database', async () => {
    const user = userEvent.setup();
    render(<ChatHome />);
    await user.click(screen.getByRole('button', { name: /lampirkan file/i }));
    expect(
      await screen.findByText(/Belum ada database\. Tambahkan folder atau file di menu Folder & Database\./),
    ).toBeInTheDocument();
  });

  it('mengirim isi file dari folder Tauri yang terdaftar', async () => {
    (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__ = {};
    tauriMocks.invoke.mockImplementation(async (cmd: string) => {
      if (cmd === 'list_saved_sources') {
        return [
          {
            id: 1,
            folder: 'C:\\data\\',
            file_name: 'a.csv',
            file_path: 'C:\\data\\a.csv',
            enabled: true,
            schema: 'Data Tabel CSV',
            rows: 1,
          },
        ];
      }
      if (cmd === 'read_chat_source_files') {
        return [{ name: 'a.csv', content_base64: 'bmFtYSxzdG9rCkJha3NvLDgK' }];
      }
      return undefined;
    });
    let body: Record<string, unknown> | null = null;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.includes('/api/v1/chat/stream')) {
          body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
          return new Response('data: {"type":"done","content":"ok","tools_called":[]}\n\n', {
            status: 200,
            headers: { 'Content-Type': 'text/event-stream' },
          });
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
    expect(body).toMatchObject({
      folders: ['C:\\data\\'],
      files: [{ name: 'a.csv', content_base64: 'bmFtYSxzdG9rCkJha3NvLDgK' }],
    });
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
    expect(
      screen.getByRole('status', { name: /agen sedang menjawab/i }),
    ).toBeInTheDocument();
    lepasStream!();
    expect(await screen.findByText('balasan dari model')).toBeInTheDocument();
    expect(
      screen.queryByRole('status', { name: /agen sedang menjawab/i }),
    ).not.toBeInTheDocument();
  });
});

describe('ChatHome riwayat sqlite/localStorage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    tauriMocks.invoke.mockReset();
    delete (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__;
    localStorage.removeItem('bisa.chat.1');
    localStorage.removeItem('bisa.chat.history');
  });

  it('menyimpan like dan dislike pesan asisten ke penyimpanan percakapan', async () => {
    sseEvents = [
      '{"type":"delta","content":"balasan dari model"}',
      '{"type":"done","content":"balasan dari model","tools_called":[]}',
    ];
    vi.stubGlobal('fetch', mockFetch());
    localStorage.setItem(
      'bisa.chat.1',
      JSON.stringify([
        { role: 'user', content: 'halo lama' },
        { role: 'assistant', content: 'balasan lama' },
      ]),
    );
    const user = userEvent.setup();
    render(<ChatHome conversationId="1" />);
    expect(await screen.findByText('balasan lama')).toBeInTheDocument();
    await user.type(
      screen.getByPlaceholderText('Tanya tentang penjualan atau stok...'),
      'halo',
    );
    await user.click(screen.getByRole('button', { name: /^kirim$/i }));
    expect(await screen.findByText('balasan dari model')).toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: /^suka$/i }).at(-1)!);
    await waitFor(() => {
      const rows = JSON.parse(localStorage.getItem('bisa.chat.1') ?? '[]') as {
        role: string;
        feedback?: string;
      }[];
      const asisten = rows.filter((r) => r.role === 'assistant');
      expect(asisten[asisten.length - 1]?.feedback).toBe('like');
    });
    await user.click(screen.getAllByRole('button', { name: /tidak suka/i }).at(-1)!);
    await waitFor(() => {
      const rows = JSON.parse(localStorage.getItem('bisa.chat.1') ?? '[]') as {
        role: string;
        feedback?: string;
      }[];
      const asisten = rows.filter((r) => r.role === 'assistant');
      expect(asisten[asisten.length - 1]?.feedback).toBe('dislike');
    });
  });

  it('memulihkan kartu WhatsApp dari metadata riwayat tersimpan', async () => {
    const whatsapp = {
      status: 'ok',
      total: 1,
      shown: 1,
      total_amount: 850000,
      rows: [
        {
          nama: 'Ibu Sari',
          nomor: '6281234567890',
          referensi: 'INV-204',
          pesan: 'Halo Ibu Sari, tagihan belum dibayar.',
          url: 'https://wa.me/6281234567890?text=Halo',
        },
      ],
    };
    localStorage.setItem(
      'bisa.chat.1',
      JSON.stringify([
        { role: 'user', content: 'kirim whatsapp' },
        {
          role: 'assistant',
          content: 'Berikut 1 draf pesan WhatsApp yang siap dikirim.',
          metadata: JSON.stringify({ whatsapp }),
        },
      ]),
    );
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 404 })));
    render(<ChatHome conversationId="1" />);
    expect(await screen.findByText('Persetujuan Kirim WhatsApp')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /kirim whatsapp/i })).toHaveAttribute(
      'href',
      'https://wa.me/6281234567890?text=Halo%20Ibu%20Sari%2C%20tagihan%20belum%20dibayar.',
    );
  });

  it('menyimpan payload WhatsApp sebagai metadata pesan asisten', async () => {
    sseEvents = [
      JSON.stringify({
        type: 'done',
        content: 'Berikut 1 draf pesan WhatsApp yang siap dikirim.',
        tools_called: ['whatsapp_drafts'],
        whatsapp: {
          status: 'ok',
          total: 1,
          shown: 1,
          rows: [
            {
              nama: 'Ibu Sari',
              nomor: '6281234567890',
              pesan: 'Halo Ibu Sari',
              url: 'https://wa.me/6281234567890?text=Halo%20Ibu%20Sari',
            },
          ],
        },
      }),
    ];
    vi.stubGlobal('fetch', mockFetch());
    localStorage.setItem(
      'bisa.chat.1',
      JSON.stringify([
        { role: 'user', content: 'halo lama' },
        { role: 'assistant', content: 'balasan lama' },
      ]),
    );
    const user = userEvent.setup();
    render(<ChatHome conversationId="1" />);
    expect(await screen.findByText('balasan lama')).toBeInTheDocument();
    await user.type(
      screen.getByPlaceholderText('Tanya tentang penjualan atau stok...'),
      'kirim wa',
    );
    await user.click(screen.getByRole('button', { name: /^kirim$/i }));
    expect(await screen.findByText('Persetujuan Kirim WhatsApp')).toBeInTheDocument();
    await waitFor(() => {
      const rows = JSON.parse(localStorage.getItem('bisa.chat.1') ?? '[]') as {
        role: string;
        metadata?: string;
      }[];
      const asisten = rows.filter((r) => r.role === 'assistant');
      const meta = JSON.parse(asisten[asisten.length - 1]?.metadata ?? '{}') as {
        whatsapp?: { status?: string };
      };
      expect(meta.whatsapp?.status).toBe('ok');
    });
  });

  it('menampilkan skeleton riwayat saat percakapan dimuat', async () => {
    (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__ = {};
    let selesai!: (rows: unknown) => void;
    tauriMocks.invoke.mockImplementation(
      () =>
        new Promise((resolve) => {
          selesai = resolve;
        }),
    );
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 404 })));
    render(<ChatHome conversationId="7" />);
    expect(
      screen.getByRole('status', { name: /memuat riwayat chat/i }),
    ).toBeInTheDocument();
    expect(screen.getAllByTestId('skeleton-user').length).toBeGreaterThan(0);
    expect(screen.getAllByTestId('skeleton-ai').length).toBeGreaterThan(0);
    await waitFor(() => expect(selesai).toBeDefined());
    await act(async () => {
      selesai([
        { id: 1, role: 'user', content: 'halo lama', feedback: '', metadata: '' },
        { id: 2, role: 'assistant', content: 'balasan lama', feedback: '', metadata: '' },
      ]);
    });
    expect(await screen.findByText('balasan lama')).toBeInTheDocument();
    expect(
      screen.queryByRole('status', { name: /memuat riwayat chat/i }),
    ).not.toBeInTheDocument();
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
