import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { storeSession, type ApiSession } from '@/lib/api';
import { Workspace } from './Workspace';

const sesi: ApiSession = {
  token: 'tok-123',
  user: { id: 'u1', email: 'owner@example.com', name: 'Owner', role: 'owner' },
  store: { id: 's1', name: 'Warung Bakso Berkah', slug: 'warung-bakso' },
  role: { name: 'owner' },
};

describe('Workspace (shell ala Docker)', () => {
  it('tamu hanya melihat Chat Agent dan pemberitahuan login', () => {
    render(<Workspace role="guest" namaUsaha="Warung Bakso Berkah" />);

    expect(
      screen.getByRole('heading', { name: /login untuk menghubungkan chat/i }),
    ).toBeInTheDocument();
    expect(screen.getByText('Belum Terhubung ke Web')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /login via web/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText('Masuk untuk mulai bertanya...'),
    ).toBeDisabled();
    expect(
      screen.queryByPlaceholderText('Tanya tentang penjualan atau stok...'),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/mode tamu/i)).not.toBeInTheDocument();
    expect(screen.getByText('Tamu')).toBeInTheDocument();
    expect(
      screen.getAllByRole('button', { name: /^masuk$/i }).length,
    ).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: /chat agent/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /overview & usage/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /folder & database/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /approval gate/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /audit log/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /pengaturan/i })).not.toBeInTheDocument();
  });

  it('menampilkan grup menu, peran aktif, dan status bar agen', () => {
    render(<Workspace role="owner" namaUsaha="Warung Bakso Berkah" />);

    expect(screen.getByText('Workspace')).toBeInTheDocument();
    expect(screen.getByText('Operasional')).toBeInTheDocument();
    expect(screen.getByText('Owner')).toBeInTheDocument();
    expect(screen.getByText(/agen berjalan/i)).toBeInTheDocument();
  });

  it('halaman chat hanya memakai thread sebagai satu-satunya area scroll', () => {
    render(<Workspace role="owner" namaUsaha="Warung Bakso Berkah" />);
    const main = document.querySelector('main');
    expect(main?.className).toContain('overflow-hidden');
    expect(main?.className).not.toContain('overflow-y-auto');
    const thread = document.getElementById('chat-thread');
    expect(thread?.className).toContain('overflow-y-auto');
    expect(thread?.className).toContain('overflow-x-hidden');
  });

  it('staff tidak melihat menu Overview & Usage maupun Pengaturan Policy', () => {
    render(<Workspace role="staff" namaUsaha="Warung Bakso Berkah" />);

    expect(
      screen.queryByRole('button', { name: /overview & usage/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /pengaturan policy/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /approval gate/i }),
    ).toBeInTheDocument();
  });

  it('memanggil onLogin saat tombol Masuk diklik', async () => {
    const user = userEvent.setup();
    const onLogin = vi.fn();
    render(
      <Workspace role="guest" namaUsaha="Warung Bakso Berkah" onLogin={onLogin} />,
    );
    await user.click(screen.getAllByRole('button', { name: /^masuk$/i })[0]);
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
    await user.click(await screen.findByRole('menuitem', { name: /hapus/i }));
    expect(screen.queryByText('Cek stok gudang')).not.toBeInTheDocument();
    localStorage.removeItem('bisa.conversations');
  });

  it('memigrasikan riwayat lokal ke akun login sehingga tetap tampil setelah login', async () => {
    localStorage.setItem(
      'bisa.conversations',
      JSON.stringify([{ id: '1', title: 'Cek stok gudang' }]),
    );
    localStorage.setItem(
      'bisa.chat.1',
      JSON.stringify([
        { role: 'user', content: 'halo lama' },
        { role: 'assistant', content: 'balasan lama' },
      ]),
    );
    storeSession(sesi);
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? 'GET';
        if (method === 'POST' && url.endsWith('/api/v1/chat/conversations')) {
          return new Response(
            JSON.stringify({ success: true, data: { id: 'srv-1', title: 'Cek stok gudang' } }),
            { status: 201 },
          );
        }
        if (method === 'POST' && url.endsWith('/messages')) {
          return new Response(JSON.stringify({ success: true, data: {} }), { status: 201 });
        }
        if (method === 'GET' && url.endsWith('/api/v1/chat/conversations')) {
          return new Response(
            JSON.stringify({
              success: true,
              data: [{ id: 'srv-1', title: 'Cek stok gudang' }],
            }),
            { status: 200 },
          );
        }
        return new Response('{}', { status: 404 });
      }),
    );
    render(<Workspace role="owner" namaUsaha="Warung Bakso Berkah" session={sesi} />);
    expect(await screen.findByText('Cek stok gudang')).toBeInTheDocument();
    expect(localStorage.getItem('bisa.chat.1')).toBeNull();
    expect(localStorage.getItem('bisa.conversations')).toBe('[]');
    vi.unstubAllGlobals();
    localStorage.clear();
  });
});
