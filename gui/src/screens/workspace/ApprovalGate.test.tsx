import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { ApprovalGate } from './ApprovalGate';

const TIKET_1 = 'Anomali diskon manual 85% pada struk #TRX-892';
const TIKET_2 = 'Ajukan draf PO restock daging sapi (+20 kg) ke Pemasok';

describe('ApprovalGate', () => {
  it('menampilkan antrean tiket Approval Gate', () => {
    render(<ApprovalGate role="owner" />);
    expect(
      screen.getByRole('heading', { name: /gerbang otorisasi pin owner/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(TIKET_1)).toBeInTheDocument();
    expect(screen.getByText(TIKET_2)).toBeInTheDocument();
  });

  it('staff hanya dapat mengajukan, tombol keputusan dinonaktifkan', () => {
    render(<ApprovalGate role="staff" />);
    expect(
      screen.getByText(/hanya owner yang dapat mengambil keputusan/i),
    ).toBeInTheDocument();
    for (const name of [/setujui/i, /tolak/i]) {
      expect(screen.getAllByRole('button', { name })[0]).toBeDisabled();
    }
  });

  it('kartu yang disetujui pindah ke langkah PIN, antrean habis memunculkan panel PIN', async () => {
    const user = userEvent.setup();
    render(<ApprovalGate role="owner" />);

    await user.click(
      screen.getAllByRole('button', { name: /^setujui$/i })[0],
    );
    // Kartu pindah ke langkah PIN; masih ada tiket di antrean jadi panel PIN belum tampil.
    expect(screen.getByText(TIKET_2)).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /konfirmasi keputusan/i }),
    ).toBeNull();

    await user.click(
      screen.getAllByRole('button', { name: /^setujui$/i })[0],
    );
    expect(
      screen.getByRole('button', { name: /konfirmasi keputusan/i }),
    ).toBeInTheDocument();
  });

  it('batalkan per kartu mengembalikan tiket ke antrean', async () => {
    const user = userEvent.setup();
    render(<ApprovalGate role="owner" />);

    await user.click(screen.getByRole('button', { name: /setujui semua/i }));
    await user.click(screen.getAllByRole('button', { name: /^batalkan$/i })[0]);
    await user.click(screen.getAllByRole('button', { name: /^batalkan$/i })[0]);

    expect(screen.getByText(TIKET_1)).toBeInTheDocument();
    expect(screen.getByText(TIKET_2)).toBeInTheDocument();
    expect(screen.getAllByText('Ditahan').length).toBeGreaterThan(0);
  });

  it('PIN valid menyetujui seluruh kartu di langkah PIN', async () => {
    const user = userEvent.setup();
    render(<ApprovalGate role="owner" />);

    await user.click(screen.getByRole('button', { name: /setujui semua/i }));
    await user.type(screen.getByPlaceholderText('4 digit'), '4821');
    await user.click(
      screen.getByRole('button', { name: /konfirmasi keputusan/i }),
    );

    expect(screen.getAllByText('Disetujui').length).toBeGreaterThan(0);
  });

  it('menampilkan galat saat PIN tidak valid', async () => {
    const user = userEvent.setup();
    render(<ApprovalGate role="owner" />);

    await user.click(screen.getByRole('button', { name: /setujui semua/i }));
    await user.type(screen.getByPlaceholderText('4 digit'), '12');
    await user.click(
      screen.getByRole('button', { name: /konfirmasi keputusan/i }),
    );

    expect(screen.getByText('PIN Owner harus 4 digit')).toBeInTheDocument();
  });
});
