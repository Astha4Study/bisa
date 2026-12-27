import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { LoginScreen } from './LoginScreen';

const loginRequest = vi.fn();
vi.mock('@/lib/api', () => ({
  loginRequest: (...args: unknown[]) => loginRequest(...args),
  isTauriRuntime: () => false,
}));

describe('LoginScreen (terhubung ke backend)', () => {
  it('menampilkan formulir masuk tanpa redirect browser', () => {
    render(<LoginScreen onSuccess={vi.fn()} />);
    expect(
      screen.getByRole('heading', { name: /masuk ke bisa desktop/i }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Kata sandi')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /google/i }),
    ).not.toBeInTheDocument();
  });

  it('mengirim kredensial ke API dan memanggil onSuccess dengan sesi', async () => {
    const user = userEvent.setup();
    const sesi = {
      token: 'tok',
      user: { id: 'u1', email: 'owner@example.com', name: 'Owner', role: 'owner' },
      store: { id: 's1', name: 'Warung Nyata', slug: 'warung-nyata' },
      role: { name: 'owner' },
    };
    loginRequest.mockResolvedValueOnce(sesi);
    const onSuccess = vi.fn();
    render(<LoginScreen onSuccess={onSuccess} />);

    await user.type(screen.getByLabelText('Email'), 'owner@example.com');
    await user.type(screen.getByLabelText('Kata sandi'), 'rahasia123');
    await user.click(screen.getByRole('button', { name: 'Masuk' }));

    expect(loginRequest).toHaveBeenCalledWith('owner@example.com', 'rahasia123');
    expect(onSuccess).toHaveBeenCalledWith(sesi);
  });

  it('menampilkan pesan error bila login gagal', async () => {
    const user = userEvent.setup();
    loginRequest.mockRejectedValueOnce(new Error('Email atau kata sandi salah.'));
    render(<LoginScreen onSuccess={vi.fn()} />);

    await user.type(screen.getByLabelText('Email'), 'owner@example.com');
    await user.type(screen.getByLabelText('Kata sandi'), 'salah');
    await user.click(screen.getByRole('button', { name: 'Masuk' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Email atau kata sandi salah.',
    );
  });
});
