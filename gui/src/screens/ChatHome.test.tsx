import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ChatHome } from './ChatHome';

describe('ChatHome', () => {
  it('menampilkan sapaan dan bilah chat di tengah halaman', () => {
    render(<ChatHome />);

    expect(
      screen.getByRole('heading', { name: /ada yang bisa bisa bantu/i }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Tulis pesan')).toBeInTheDocument();
    expect(screen.getByText('BISA Agent 1.0')).toBeInTheDocument();
  });

  it('mengirim pesan dan menampilkan balasan agen', async () => {
    const user = userEvent.setup();
    const onKirim = vi.fn();
    render(<ChatHome onKirim={onKirim} />);

    await user.type(
      screen.getByLabelText('Tulis pesan'),
      'Cek anomali penjualan hari ini',
    );
    await user.click(screen.getByRole('button', { name: /kirim pesan/i }));

    expect(onKirim).toHaveBeenCalledWith(
      'Cek anomali penjualan hari ini',
      'chat',
    );
    expect(
      screen.getAllByText('Cek anomali penjualan hari ini').length,
    ).toBeGreaterThan(0);
    expect(
      screen.getByText(/saya sudah menerima instruksi/i),
    ).toBeInTheDocument();
  });

  it('mengganti mode Chat ke Agen', async () => {
    const user = userEvent.setup();
    render(<ChatHome />);

    const tombolAgen = screen.getByRole('button', { name: 'Agen' });
    expect(tombolAgen).toHaveAttribute('aria-pressed', 'false');

    await user.click(tombolAgen);
    expect(tombolAgen).toHaveAttribute('aria-pressed', 'true');
  });

  it('menjalankan saran cepat saat chip diklik', async () => {
    const user = userEvent.setup();
    const onKirim = vi.fn();
    render(<ChatHome onKirim={onKirim} />);

    await user.click(
      screen.getByRole('button', { name: /audit faktur jatuh tempo/i }),
    );

    expect(onKirim).toHaveBeenCalledWith(
      'Audit faktur jatuh tempo minggu ini',
      'chat',
    );
  });
});
