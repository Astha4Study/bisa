import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { DesktopSync } from './DesktopSync';

describe('DesktopSync', () => {
  it('menampilkan sumber data lokal yang diizinkan', () => {
    render(<DesktopSync role="admin" />);
    expect(
      screen.getByRole('checkbox', { name: /kasir_umkm\.db/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('checkbox', { name: /laporan_penjualan\.xlsx/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('checkbox', { name: /faktur_pemasok\.db/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/tbl_transaksi, tbl_item/)).toBeInTheDocument();
  });

  it('admin dapat mengubah izin sumber lokal', async () => {
    const user = userEvent.setup();
    render(<DesktopSync role="admin" />);
    const checkbox = screen.getByRole('checkbox', {
      name: /kasir_umkm\.db/i,
    });
    expect(checkbox).toBeChecked();
    await user.click(checkbox);
    expect(checkbox).not.toBeChecked();
  });

  it('non-admin tidak dapat mengubah izin sumber lokal', () => {
    render(<DesktopSync role="owner" />);
    expect(
      screen.getByRole('checkbox', { name: /kasir_umkm\.db/i }),
    ).toBeDisabled();
    expect(
      screen.getByText(/hanya admin yang dapat mengubah izin sumber lokal/i),
    ).toBeInTheDocument();
  });
});
