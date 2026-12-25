import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { LoginScreen } from './LoginScreen';

describe('LoginScreen', () => {
  it('menampilkan form login BISA Desktop', () => {
    render(<LoginScreen onSuccess={vi.fn()} />);
    expect(
      screen.getByRole('heading', { name: /masuk ke bisa desktop/i }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Kata sandi')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^masuk$/i })).toBeInTheDocument();
  });

  it('menampilkan galat validasi saat submit kosong', async () => {
    const user = userEvent.setup();
    render(<LoginScreen onSuccess={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /^masuk$/i }));

    expect(screen.getByText('Email wajib diisi')).toBeInTheDocument();
    expect(screen.getByText('Kata sandi wajib diisi')).toBeInTheDocument();
  });

  it('memanggil onSuccess dengan email setelah submit valid', async () => {
    const user = userEvent.setup();
    const onSuccess = vi.fn();
    render(<LoginScreen onSuccess={onSuccess} />);

    await user.type(screen.getByLabelText('Email'), 'pakbudi@warung.id');
    await user.type(screen.getByLabelText('Kata sandi'), 'rahasia123');
    await user.click(screen.getByRole('button', { name: /^masuk$/i }));

    expect(onSuccess).toHaveBeenCalledWith('pakbudi@warung.id');
  });

  it('menyaring input sandi secara default dan bisa ditampilkan', async () => {
    const user = userEvent.setup();
    render(<LoginScreen onSuccess={vi.fn()} />);

    const sandi = screen.getByLabelText('Kata sandi');
    expect(sandi).toHaveAttribute('type', 'password');
    await user.click(screen.getByRole('button', { name: /tampilkan sandi/i }));
    expect(sandi).toHaveAttribute('type', 'text');
  });
});
