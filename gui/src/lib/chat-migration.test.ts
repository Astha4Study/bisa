import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  idPercakapanAdaDiServer,
  storeSession,
  type ApiSession,
} from './api';
import { migrasiRiwayatLokalKeServer } from './chat-migration';

const sesi: ApiSession = {
  token: 'tok-123',
  user: { id: 'u1', email: 'owner@example.com', name: 'Owner', role: 'owner' },
  store: { id: 's1', name: 'Warung Nyata', slug: 'warung-nyata' },
  role: { name: 'owner' },
};

function mockServer() {
  return vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method ?? 'GET';
    if (method === 'POST' && url.endsWith('/api/v1/chat/conversations')) {
      return new Response(
        JSON.stringify({
          success: true,
          data: { id: 'conv-server-1', title: 'Cek stok' },
        }),
        { status: 201 },
      );
    }
    if (method === 'POST' && url.endsWith('/messages')) {
      return new Response(JSON.stringify({ success: true, data: {} }), {
        status: 201,
      });
    }
    if (method === 'POST' && url.endsWith('/feedback')) {
      return new Response(null, { status: 204 });
    }
    return new Response(JSON.stringify({ success: false }), { status: 404 });
  });
}

describe('migrasiRiwayatLokalKeServer', () => {
  beforeEach(() => {
    localStorage.clear();
    storeSession(sesi);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it('memindahkan riwayat lokal ke akun login lalu menghapus salinan lokal', async () => {
    localStorage.setItem(
      'bisa.conversations',
      JSON.stringify([{ id: '1', title: 'Cek stok' }]),
    );
    localStorage.setItem(
      'bisa.chat.1',
      JSON.stringify([
        { role: 'user', content: 'halo lama' },
        { role: 'assistant', content: 'balasan lama', feedback: 'like' },
      ]),
    );
    const fetchMock = mockServer();
    vi.stubGlobal('fetch', fetchMock);

    await migrasiRiwayatLokalKeServer();

    const calls = fetchMock.mock.calls.map(([url, init]) => ({
      url: String(url),
      method: init?.method ?? 'GET',
      body: init?.body ? JSON.parse(String(init.body)) : null,
    }));
    expect(calls[0]).toMatchObject({
      method: 'POST',
      body: { title: 'Cek stok' },
    });
    expect(calls[1]).toMatchObject({
      url: '/api/v1/chat/conversations/conv-server-1/messages',
      body: { role: 'user', content: 'halo lama' },
    });
    expect(calls[2]).toMatchObject({
      body: { role: 'assistant', content: 'balasan lama' },
    });
    expect(calls[3]).toMatchObject({
      url: '/api/v1/chat/conversations/conv-server-1/feedback',
      body: { content: 'balasan lama', feedback: 'like' },
    });
    expect(idPercakapanAdaDiServer('conv-server-1')).toBe(true);
    expect(localStorage.getItem('bisa.chat.1')).toBeNull();
    expect(localStorage.getItem('bisa.conversations')).toBe('[]');
  });

  it('tidak menghapus riwayat lokal dan membersihkan percakapan server bila gagal di tengah', async () => {
    localStorage.setItem(
      'bisa.conversations',
      JSON.stringify([{ id: '1', title: 'Cek stok' }]),
    );
    localStorage.setItem(
      'bisa.chat.1',
      JSON.stringify([{ role: 'user', content: 'halo lama' }]),
    );
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? 'GET';
      if (method === 'POST' && url.endsWith('/api/v1/chat/conversations')) {
        return new Response(
          JSON.stringify({ success: true, data: { id: 'conv-gagal', title: 'Cek stok' } }),
          { status: 201 },
        );
      }
      if (method === 'POST' && url.endsWith('/messages')) {
        return new Response(JSON.stringify({ success: false }), { status: 500 });
      }
      if (method === 'DELETE' && url.endsWith('/api/v1/chat/conversations/conv-gagal')) {
        return new Response(null, { status: 204 });
      }
      return new Response('{}', { status: 404 });
    });
    vi.stubGlobal('fetch', fetchMock);

    await migrasiRiwayatLokalKeServer();

    expect(
      fetchMock.mock.calls.some(
        ([url, init]) =>
          (init?.method ?? 'GET') === 'DELETE' &&
          String(url).endsWith('/api/v1/chat/conversations/conv-gagal'),
      ),
    ).toBe(true);
    expect(localStorage.getItem('bisa.chat.1')).not.toBeNull();
    expect(localStorage.getItem('bisa.conversations')).toContain('Cek stok');
  });

  it('tidak memigrasikan riwayat anonim ke akun kedua setelah akun pertama memilikinya', async () => {
    localStorage.setItem(
      'bisa.conversations',
      JSON.stringify([{ id: '1', title: 'Cek stok' }]),
    );
    localStorage.setItem(
      'bisa.chat.1',
      JSON.stringify([{ role: 'user', content: 'halo lama' }]),
    );
    vi.stubGlobal('fetch', mockServer());
    await migrasiRiwayatLokalKeServer();

    storeSession({
      ...sesi,
      token: 'tok-456',
      user: { ...sesi.user, id: 'u2', email: 'other@example.com' },
    });
    const fetchMock = mockServer();
    vi.stubGlobal('fetch', fetchMock);
    await migrasiRiwayatLokalKeServer();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(idPercakapanAdaDiServer('conv-server-1')).toBe(false);
  });
});
