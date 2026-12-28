import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DatabaseSources } from './DatabaseSources';

describe('DatabaseSources', () => {
  it('menampilkan sumber database lokal dan membuka Desktop Sync', async () => {
    const onNavigate = vi.fn();
    render(<DatabaseSources onNavigate={onNavigate} />);

    expect(screen.getByText('Sumber Database Lokal')).toBeInTheDocument();
    expect(screen.getByText('kasir_umkm.db')).toBeInTheDocument();
    expect(screen.getByText('laporan_penjualan.xlsx')).toBeInTheDocument();
    expect(screen.getByText('faktur_pemasok.db')).toBeInTheDocument();

    await userEvent.setup().click(
      screen.getByRole('button', { name: /kelola sumber/i }),
    );
    expect(onNavigate).toHaveBeenCalledWith('desktop-sync');
  });
});
