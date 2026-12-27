import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Workspace } from './Workspace';

describe('Workspace (shell ala Docker)', () => {
  it('membuka halaman chat sebagai tamu tanpa login', () => {
    render(<Workspace role="guest" namaUsaha="Warung Bakso Berkah" />);

    expect(screen.getByRole('heading', { name: /ada yang bisa dibantu/i })).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText('Tanya apa saja tentang penjualan atau stok Anda...'),
    ).toBeInTheDocument();
    expect(screen.getByText('Tamu')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /^masuk$/i }),
    ).toBeInTheDocument();
  });

  it('tamu dapat membuka semua interface lewat sidebar', async () => {
    const user = userEvent.setup();
    render(<Workspace role="guest" namaUsaha="Warung Bakso Berkah" />);

    expect(screen.getByRole('button', { name: /folder & database/i })).toBeInTheDocument();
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

  it('memanggil onLogin saat tombol Masuk diklik', async () => {
    const user = userEvent.setup();
    const onLogin = vi.fn();
    render(
      <Workspace role="guest" namaUsaha="Warung Bakso Berkah" onLogin={onLogin} />,
    );
    await user.click(screen.getByRole('button', { name: /^masuk$/i }));
    expect(onLogin).toHaveBeenCalled();
  });

  it('membuka dan menutup drawer menu lewat tombol di top bar', async () => {
    const user = userEvent.setup();
    render(<Workspace role="guest" namaUsaha="Warung Bakso Berkah" />);

    const buka = screen.getByRole('button', { name: /buka menu/i });
    expect(buka).toHaveAttribute('aria-expanded', 'false');

    await user.click(buka);
    expect(buka).toHaveAttribute('aria-expanded', 'true');

    await user.click(screen.getByRole('button', { name: /tutup menu/i }));
    expect(buka).toHaveAttribute('aria-expanded', 'false');
  });

  it('menampilkan dropdown profil berisi Keluar saat sudah masuk', async () => {
    const user = userEvent.setup();
    const onLogout = vi.fn();
    render(
      <Workspace role="owner" namaUsaha="Warung Bakso Berkah" onLogout={onLogout} />,
    );
    await user.click(screen.getByRole('button', { name: /menu pengguna/i }));
    await user.click(await screen.findByRole('menuitem', { name: /keluar/i }));
    expect(onLogout).toHaveBeenCalled();
  });
});

describe('Sidebar riwayat chat', () => {
  it('menampilkan titik tiga dan bisa menghapus riwayat', async () => {
    localStorage.setItem(
      'bisa.conversations',
      JSON.stringify([{ id: 1, title: 'Cek stok gudang' }]),
    );
    const user = userEvent.setup();
    render(<Workspace role="guest" namaUsaha="Warung Bakso Berkah" />);
    expect(await screen.findByText('Cek stok gudang')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /menu chat cek stok gudang/i }));
    await user.click(screen.getByRole('button', { name: /hapus/i }));
    expect(screen.queryByText('Cek stok gudang')).not.toBeInTheDocument();
    localStorage.removeItem('bisa.conversations');
  });
});
