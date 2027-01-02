import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearSession,
  deleteUserRequest,
  getToken,
  listDesktopLogsRequest,
  listDesktopSourcesRequest,
  listDevicesRequest,
  listUsersRequest,
  loginRequest,
  logoutRequest,
  meRequest,
  meWithToken,
  overviewRequest,
  registerDeviceRequest,
  revokeDeviceRequest,
  storeSession,
  updateStoreProfileRequest,
  updateUserRequest,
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

  it('listDevicesRequest dan revokeDeviceRequest memakai endpoint perangkat', async () => {
    storeSession(sesi);
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          data: [
            {
              id: 'dev-1',
              device_name: 'Laptop Kasir',
              device_type: 'desktop',
              current: true,
            },
          ],
        }),
      })
      .mockResolvedValueOnce({ ok: true, status: 204, json: async () => null });
    vi.stubGlobal('fetch', fetchMock);

    const devices = await listDevicesRequest();
    await revokeDeviceRequest('dev-1');

    expect(devices[0].id).toBe('dev-1');
    expect(fetchMock.mock.calls[0][0]).toContain('/api/v1/devices');
    expect(fetchMock.mock.calls[1][0]).toContain('/api/v1/devices/dev-1');
    expect(fetchMock.mock.calls[1][1].method).toBe('DELETE');
  });

  it('updateStoreProfileRequest mengirim identitas usaha ke PUT /store', async () => {
    storeSession(sesi);
    const storeBaru = {
      ...sesi.store,
      name: 'Warung Baru',
      type: 'jasa',
      address: 'Jl. Baru 1',
    };
    const fetchMock = mockFetch(200, { success: true, data: storeBaru });

    const hasil = await updateStoreProfileRequest({
      name: 'Warung Baru',
      type: 'jasa',
      address: 'Jl. Baru 1',
    });

    expect(hasil).toEqual(storeBaru);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain('/api/v1/store');
    expect(init.method).toBe('PUT');
    expect(JSON.parse(init.body)).toEqual({
      name: 'Warung Baru',
      type: 'jasa',
      address: 'Jl. Baru 1',
    });
  });

  it('listDesktopSourcesRequest dan listDesktopLogsRequest mengambil data server', async () => {
    storeSession(sesi);
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          data: [
            {
              id: 'srv-1',
              folder: 'C:\\Data\\',
              file_name: 'kasir.db',
              file_path: 'C:\\Data\\kasir.db',
              kind: 'Database SQLite',
              schema: 'tbl_transaksi',
              rows: 10,
              enabled: true,
              updated_at: '2026-12-31T09:00:00Z',
            },
          ],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          data: [
            {
              id: 'log-1',
              source: 'kasir.db',
              folder: 'C:\\Data\\',
              change: 'Sinkronisasi manual',
              detail: '10 baris terbaca',
              status: 'Berhasil',
              duration_ms: 12,
              size_bytes: 2048,
              created_at: '2026-12-31T09:00:00Z',
            },
          ],
        }),
      });
    vi.stubGlobal('fetch', fetchMock);

    const sources = await listDesktopSourcesRequest();
    const logs = await listDesktopLogsRequest();

    expect(sources[0].file_name).toBe('kasir.db');
    expect(logs[0].change).toBe('Sinkronisasi manual');
    expect(fetchMock.mock.calls[0][0]).toContain('/api/v1/desktop/sources');
    expect(fetchMock.mock.calls[1][0]).toContain('/api/v1/desktop/logs');
  });

  it('overviewRequest memanggil /api/v1/overview dengan range dan bearer token', async () => {
    storeSession(sesi);
    const fetchMock = mockFetch(200, {
      success: true,
      data: {
        range: 'month',
        timezone: 'Asia/Jakarta',
        generated_at: '2027-01-01T06:00:00Z',
        summary: {
          requests: 0,
          errors: 0,
          tokens_in: 0,
          tokens_out: 0,
          tokens_total: 0,
          cost_idr: 0,
          avg_requests_per_day: 0,
          avg_cost_per_day: 0,
          previous: { requests: 0, tokens_in: 0, tokens_out: 0, tokens_total: 0, cost_idr: 0 },
        },
        daily: [],
        breakdown: [],
        desktop: { sources_total: 0, sources_active: 0, rows_total: 0, last_sync_at: null },
        recent_activity: [],
      },
    });

    const hasil = await overviewRequest('month');

    expect(hasil.range).toBe('month');
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain('/api/v1/overview?range=month');
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer tok-123');
  });

  it('updateUserRequest dan deleteUserRequest memanggil endpoint users dengan id', async () => {
    storeSession(sesi);
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          data: {
            id: 'u2',
            name: 'Rina Baru',
            email: 'rina@example.com',
            role: 'staff',
            is_active: true,
          },
        }),
      })
      .mockResolvedValueOnce({ ok: true, status: 204, json: async () => null });
    vi.stubGlobal('fetch', fetchMock);

    const updated = await updateUserRequest('u2', {
      name: 'Rina Baru',
      email: 'rina@example.com',
    });
    await deleteUserRequest('u2');

    expect(updated.name).toBe('Rina Baru');
    expect(fetchMock.mock.calls[0][0]).toContain('/api/v1/users/u2');
    expect(fetchMock.mock.calls[0][1].method).toBe('PUT');
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      name: 'Rina Baru',
      email: 'rina@example.com',
    });
    expect(fetchMock.mock.calls[1][0]).toContain('/api/v1/users/u2');
    expect(fetchMock.mock.calls[1][1].method).toBe('DELETE');
  });
});
