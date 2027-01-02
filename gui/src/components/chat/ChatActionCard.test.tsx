import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ChatActionCard } from './ChatActionCard';
import type { Turn } from './types';

function turn(overrides: Partial<Turn> = {}): Turn {
  return {
    id: 1,
    userText: 'Buat PO restock daging sapi 20 kg',
    reply: 'Draf PO siap ditinjau.',
    steps: [
      {
        id: 'c1',
        agent: 'Penyusun Aksi',
        tool: 'susun_aksi',
        tujuan: 'po_restock',
        status: 'selesai',
        hasil: '**PO #PO-221** untuk Pemasok Jaya, total Rp 750.000.',
      },
    ],
    selesai: true,
    needsApproval: true,
    actionLabel: 'Setujui Draf Aksi',
    ...overrides,
  };
}

describe('ChatActionCard', () => {
  it('menyesuaikan judul dan draf aksi dari pesan pengguna lalu memanggil onSetuju', async () => {
    const onSetuju = vi.fn();
    const user = userEvent.setup();
    render(<ChatActionCard onSetuju={onSetuju} turn={turn()} />);

    expect(screen.getByText('Persetujuan Buat PO Pemasok')).toBeInTheDocument();
    expect(screen.getByText('Draf aksi dari agen')).toBeInTheDocument();
    expect(screen.getByText(/PO #PO-221/)).toBeInTheDocument();
    expect(screen.getByText('Otomatis tercatat di Audit Log')).toBeInTheDocument();
    expect(screen.getByText('Menunggu Persetujuan')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /setujui po/i }));
    expect(onSetuju).toHaveBeenCalledWith(1);
  });

  it('mengubah status saat ditunda, dilanjutkan, lalu ditolak', async () => {
    const user = userEvent.setup();
    render(<ChatActionCard onSetuju={vi.fn()} turn={turn({ userText: 'Audit kasir' })} />);

    await user.click(screen.getByRole('button', { name: /nanti \(approval gate\)/i }));
    expect(screen.getByText('Ditunda di Approval Gate')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /lanjutkan tinjau/i }));
    expect(screen.getByText('Menunggu Persetujuan')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^tolak$/i }));
    expect(screen.getByText('Ditolak')).toBeInTheDocument();
    expect(screen.getByText(/tidak ada aksi yang dijalankan/i)).toBeInTheDocument();
  });
});
