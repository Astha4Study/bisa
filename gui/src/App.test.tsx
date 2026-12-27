import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { clearSession, storeSession } from '@/lib/api';

const apiMocks = {
  loginRequest: vi.fn(),
  meRequest: vi.fn(),
  logoutRequest: vi.fn(),
};

vi.mock('@/lib/api', async (importOriginal) => {
  const asli = await importOriginal<typeof import('@/lib/api')>();
  return {
    ...asli,
    loginRequest: (...args: unknown[]) => apiMocks.loginRequest(...args),
    meRequest: () => apiMocks.meRequest(),
    logoutRequest: () => apiMocks.logoutRequest(),
  };
});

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
  });
  afterEach(() => localStorage.clear());

  it('tamu langsung melihat chat dan bisa membuka login tanpa redirect browser', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(
      screen.getByRole('heading', { name: /ada yang bisa bisa bantu/i }),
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
});
