import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Workspace } from './Workspace';

describe('Workspace (shell ala Docker)', () => {
  it('membuka halaman chat sebagai tamu tanpa login', () => {
    render(<Workspace role="guest" namaUsaha="Warung Bakso Berkah" />);

    expect(
      screen.getByRole('heading', { name: /ada yang bisa bisa bantu/i }),
    ).toBeInTheDocument();
    expect(screen.getByText('Tamu')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /^masuk$/i }),
    ).toBeInTheDocument();
  });

  it('tamu dapat membuka semua interface lewat sidebar', async () => {
    const user = userEvent.setup();
    render(<Workspace role="guest" namaUsaha="Warung Bakso Berkah" />);

    expect(screen.getByRole('button', { name: /kasir pos/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /desktop sync/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /audit log/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /pengaturan policy/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /approval gate/i }));

    expect(
      screen.getByRole('heading', { name: /gerbang otorisasi pin owner/i }),
    ).toBeInTheDocument();
  });

  it('menampilkan grup menu, peran aktif, dan status bar agen', () => {
    render(<Workspace role="owner" namaUsaha="Warung Bakso Berkah" />);

    expect(screen.getByText('Workspace')).toBeInTheDocument();
    expect(screen.getByText('Operasional')).toBeInTheDocument();
    expect(screen.getByText('Pengaturan')).toBeInTheDocument();
    expect(screen.getByText('Owner')).toBeInTheDocument();
    expect(screen.getByText(/agen berjalan/i)).toBeInTheDocument();
  });

  it('membuka halaman Kasir POS dari sidebar', async () => {
    const user = userEvent.setup();
    render(<Workspace role="guest" namaUsaha="Warung Bakso Berkah" />);

    await user.click(screen.getByRole('button', { name: /kasir pos/i }));

    expect(
      screen.getByRole('heading', { name: /pesanan aktif/i }),
    ).toBeInTheDocument();
  });

  it('memanggil onLogin saat tombol Masuk diklik', async () => {
    const user = userEvent.setup();
    const onLogin = vi.fn();
    render(
      <Workspace role="guest" namaUsaha="Warung Bakso Berkah" onLogin={onLogin} />,
    );
    await user.click(screen.getByRole('button', { name: /^masuk$/i }));
    expect(onLogin).toHaveBeenCalled();
  });

  it('menampilkan tombol Keluar saat sudah masuk', async () => {
    const user = userEvent.setup();
    const onLogout = vi.fn();
    render(
      <Workspace role="owner" namaUsaha="Warung Bakso Berkah" onLogout={onLogout} />,
    );
    await user.click(screen.getByRole('button', { name: /keluar/i }));
    expect(onLogout).toHaveBeenCalled();
  });
});
