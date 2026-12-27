import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearSession,
  getToken,
  listUsersRequest,
  loginRequest,
  logoutRequest,
  meRequest,
  meWithToken,
  registerDeviceRequest,
  storeSession,
  type ApiSession,
} from './api';

const sesi: ApiSession = {
  token: 'tok-123',
  user: { id: 'u1', email: 'owner@example.com', name: 'Owner', role: 'owner' },
  store: { id: 's1', name: 'Warung Nyata', slug: 'warung-nyata' },
  role: { name: 'owner' },
};

function mockFetch(status: number, body: unknown) {
  const fn = vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  });
  vi.stubGlobal('fetch', fn);
  return fn;
}

describe('api client', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('loginRequest mengirim kredensial ke /api/v1/auth/login dan mengembalikan sesi', async () => {
    const fetchMock = mockFetch(200, { success: true, data: sesi });
    const hasil = await loginRequest('owner@example.com', 'rahasia');

    expect(hasil).toEqual(sesi);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain('/api/v1/auth/login');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toEqual({
      email: 'owner@example.com',
      password: 'rahasia',
    });
  });

  it('loginRequest melempar pesan error dari backend', async () => {
    mockFetch(401, {
      success: false,
      error: { code: 'INVALID_CREDENTIALS', message: 'Email atau kata sandi salah.' },
    });
    await expect(loginRequest('x@y.z', 'salah')).rejects.toThrow(
      'Email atau kata sandi salah.',
    );
  });

  it('meRequest mengirim header Authorization dari token tersimpan', async () => {
    storeSession(sesi);
    const fetchMock = mockFetch(200, {
      success: true,
      data: { user: sesi.user, store: sesi.store, role: sesi.role },
    });
    const me = await meRequest();

    expect(me.store.name).toBe('Warung Nyata');
    const [, init] = fetchMock.mock.calls[0];
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer tok-123');
    expect(getToken()).toBe('tok-123');
  });

  it('listUsersRequest mengambil daftar user dengan bearer token', async () => {
    storeSession(sesi);
    const fetchMock = mockFetch(200, {
      success: true,
      data: [{ id: 'u1', name: 'Owner', email: 'owner@example.com', role: 'owner', is_active: true }],
    });
    const users = await listUsersRequest();
    expect(users).toHaveLength(1);
    expect(fetchMock.mock.calls[0][0]).toContain('/api/v1/users');
  });

  it('logoutRequest memanggil endpoint logout lalu menghapus sesi lokal', async () => {
    storeSession(sesi);
    const fetchMock = mockFetch(204, null);
    await logoutRequest();
    expect(fetchMock.mock.calls[0][0]).toContain('/api/v1/auth/logout');
    expect(getToken()).toBeNull();
    clearSession();
  });

  it('meWithToken memverifikasi token deep-link tanpa menyimpan token lama', async () => {
    const fetchMock = mockFetch(200, {
      success: true,
      data: { user: sesi.user, store: sesi.store, role: sesi.role },
    });
    const me = await meWithToken('tok-deeplink');
    expect(me.store.name).toBe('Warung Nyata');
    expect(fetchMock.mock.calls[0][0]).toContain('/api/v1/auth/me');
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer tok-deeplink');
  });

  it('registerDeviceRequest mengirim nama & tipe perangkat dengan bearer token', async () => {
    storeSession(sesi);
    const fetchMock = mockFetch(204, null);
    await registerDeviceRequest('BISA Desktop • Windows', 'desktop');
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain('/api/v1/devices');
    expect(init.method).toBe('POST');
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer tok-123');
    expect(JSON.parse(init.body)).toEqual({
      name: 'BISA Desktop • Windows',
      type: 'desktop',
    });
  });
});
