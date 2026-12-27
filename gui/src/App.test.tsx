import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { clearSession, storeSession } from '@/lib/api';

const apiMocks = vi.hoisted(() => ({
  loginRequest: vi.fn(),
  meRequest: vi.fn(),
  logoutRequest: vi.fn(),
  meWithToken: vi.fn(),
  registerDeviceRequest: vi.fn(),
  tauri: { value: false },
}));
const openUrlMock = vi.hoisted(() => vi.fn());
const deepMock = vi.hoisted(() => ({
  callback: null as null | ((urls: string[]) => void),
  current: [] as string[],
}));

vi.mock('@/lib/api', async (importOriginal) => {
  const asli = await importOriginal<typeof import('@/lib/api')>();
  return {
    ...asli,
    loginRequest: (...args: unknown[]) => apiMocks.loginRequest(...args),
    meRequest: () => apiMocks.meRequest(),
    logoutRequest: () => apiMocks.logoutRequest(),
    meWithToken: (token: string) => apiMocks.meWithToken(token),
    registerDeviceRequest: (name: string, type: string) =>
      apiMocks.registerDeviceRequest(name, type),
    isTauriRuntime: () => apiMocks.tauri.value,
  };
});
vi.mock('@tauri-apps/plugin-opener', () => ({
  openUrl: (url: string) => openUrlMock(url),
}));
vi.mock('@tauri-apps/plugin-deep-link', () => ({
  onOpenUrl: async (cb: (urls: string[]) => void) => {
    deepMock.callback = cb;
    return () => {};
  },
  getCurrent: async () => deepMock.current,
}));

const sesi = {
  token: 'tok-123',
  user: { id: 'u1', email: 'owner@example.com', name: 'Owner', role: 'owner' },
  store: { id: 's1', name: 'Warung Nyata', slug: 'warung-nyata' },
  role: { name: 'owner' },
};

describe('App flow terhubung ke backend', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    apiMocks.tauri.value = false;
    apiMocks.registerDeviceRequest.mockResolvedValue(undefined);
    deepMock.callback = null;
    deepMock.current = [];
  });
  afterEach(() => localStorage.clear());

  it('tamu langsung melihat chat dan bisa membuka login tanpa redirect browser', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(
      screen.getByText(
        /cek stok daging bakso dan mi kuning, lalu carikan harga pemasok/i,
      ),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^masuk$/i }));
    expect(
      screen.getByRole('heading', { name: /masuk ke bisa desktop/i }),
    ).toBeInTheDocument();
  });

  it('login berhasil memakai data toko & peran dari API', async () => {
    const user = userEvent.setup();
    apiMocks.loginRequest.mockResolvedValueOnce(sesi);
    render(<App />);

    await user.click(screen.getByRole('button', { name: /^masuk$/i }));
    await user.type(screen.getByLabelText('Email'), 'owner@example.com');
    await user.type(screen.getByLabelText('Kata sandi'), 'rahasia123');
    await user.click(screen.getByRole('button', { name: 'Masuk' }));

    expect(await screen.findByText('Owner')).toBeInTheDocument();
    expect(screen.getByText('Warung Nyata')).toBeInTheDocument();
  });

  it('memulihkan sesi tersimpan lewat /auth/me saat aplikasi dibuka', async () => {
    storeSession(sesi);
    apiMocks.meRequest.mockResolvedValueOnce({
      user: sesi.user,
      store: sesi.store,
      role: sesi.role,
    });
    render(<App />);

    expect(await screen.findByText('Owner')).toBeInTheDocument();
    expect(screen.getByText('Warung Nyata')).toBeInTheDocument();
  });

  it('sesi tidak valid dibuang dan kembali ke mode tamu', async () => {
    storeSession(sesi);
    apiMocks.meRequest.mockRejectedValueOnce(new Error('Sesi tidak valid.'));
    render(<App />);

    expect(await screen.findByText('Tamu')).toBeInTheDocument();
    expect(localStorage.getItem('bisa.session.token')).toBeNull();
    clearSession();
  });

  it('di Tauri, Masuk membuka website login di browser lalu menunggu token deep-link', async () => {
    apiMocks.tauri.value = true;
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /^masuk$/i }));

    expect(openUrlMock).toHaveBeenCalledWith(
      expect.stringContaining('/login?desktop=1'),
    );
    expect(
      await screen.findByRole('heading', { name: /menunggu login di browser/i }),
    ).toBeInTheDocument();

    apiMocks.meWithToken.mockResolvedValueOnce({
      user: sesi.user,
      store: sesi.store,
      role: sesi.role,
    });
    await act(async () => {
      deepMock.callback?.(['bisa://auth?token=tok-deeplink']);
    });

    expect(apiMocks.meWithToken).toHaveBeenCalledWith('tok-deeplink');
    expect(await screen.findByText('Owner')).toBeInTheDocument();
    expect(screen.getByText('Warung Nyata')).toBeInTheDocument();
    expect(apiMocks.registerDeviceRequest).toHaveBeenCalledWith(
      expect.stringContaining('BISA Desktop'),
      'desktop',
    );
  });

  it('deep-link yang masuk saat aplikasi dibuka langsung memulihkan sesi', async () => {
    apiMocks.tauri.value = true;
    deepMock.current = ['bisa://auth?token=tok-cold'];
    apiMocks.meWithToken.mockResolvedValueOnce({
      user: sesi.user,
      store: sesi.store,
      role: sesi.role,
    });
    render(<App />);

    expect(await screen.findByText('Owner')).toBeInTheDocument();
    expect(apiMocks.meWithToken).toHaveBeenCalledWith('tok-cold');
  });
});
