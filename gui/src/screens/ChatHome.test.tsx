import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ChatHome } from './ChatHome';

describe('ChatHome', () => {
  it('menampilkan contoh percakapan dan bilah chat seperti t.html', () => {
    render(<ChatHome />);

    expect(
      screen.getByText(
        /cek stok daging bakso dan mi kuning, lalu carikan harga pemasok/i,
      ),
    ).toBeInTheDocument();
    expect(screen.getByText('Agen Utama BISA')).toBeInTheDocument();
    expect(
      screen.getByLabelText('Tulis perintah untuk Agen Utama BISA'),
    ).toBeInTheDocument();
    expect(screen.getByText('BISA Agent 1.0')).toBeInTheDocument();
  });

  it('menampilkan sapaan setelah menekan Percakapan baru', async () => {
    const user = userEvent.setup();
    render(<ChatHome />);

    await user.click(screen.getByRole('button', { name: /percakapan baru/i }));

    expect(
      screen.getByRole('heading', { name: /ada yang bisa dibantu/i }),
    ).toBeInTheDocument();
  });

  it('mengirim pesan dan menampilkan pesan pengguna', async () => {
    const user = userEvent.setup();
    const onKirim = vi.fn();
    render(<ChatHome onKirim={onKirim} />);

    await user.type(
      screen.getByLabelText('Tulis perintah untuk Agen Utama BISA'),
      'Cek anomali penjualan hari ini',
    );
    await user.click(
      screen.getByRole('button', { name: /kirim perintah/i }),
    );

    expect(onKirim).toHaveBeenCalledWith(
      'Cek anomali penjualan hari ini',
      'agen',
    );
    expect(
      screen.getAllByText('Cek anomali penjualan hari ini').length,
    ).toBeGreaterThan(0);
  });

  it('memilih mode Chat dan Agen', async () => {
    const user = userEvent.setup();
    render(<ChatHome />);

    const tombolChat = screen.getByRole('button', { name: 'Chat' });
    const tombolAgen = screen.getByRole('button', { name: 'Agen' });
    expect(tombolAgen).toHaveAttribute('aria-pressed', 'true');
    expect(tombolChat).toHaveAttribute('aria-pressed', 'false');

    await user.click(tombolChat);
    expect(tombolChat).toHaveAttribute('aria-pressed', 'true');
    expect(tombolAgen).toHaveAttribute('aria-pressed', 'false');
  });

  it('menjalankan preset saat chip saran diklik', async () => {
    const user = userEvent.setup();
    const onKirim = vi.fn();
    render(<ChatHome onKirim={onKirim} />);

    await user.click(
      screen.getByRole('button', { name: /audit diskon kasir hari ini/i }),
    );

    expect(onKirim).toHaveBeenCalledWith(
      'Audit semua transaksi diskon kasir hari ini dan cocokkan dengan batas aturan Policy.',
      'agen',
    );
  });

  it('menjalankan Thinking, 2 Sub-Agent, lalu menampilkan balasan akhir', () => {
    vi.useFakeTimers();
    try {
      render(<ChatHome />);

      fireEvent.click(
        screen.getByRole('button', { name: /cek stok & harga pemasok/i }),
      );
      expect(
        screen.getByText('Thinking — Menganalisis permintaan...'),
      ).toBeInTheDocument();

      act(() => {
        vi.advanceTimersByTime(900);
      });
      expect(
        screen.getAllByText('2 Sub-Agent sedang memproses di belakang layar...')
          .length,
      ).toBeGreaterThan(0);

      act(() => {
        vi.advanceTimersByTime(1750);
      });
      expect(
        screen.getByRole('button', { name: /setujui po #stk-091/i }),
      ).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });
});
