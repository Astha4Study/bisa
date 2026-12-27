import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DesktopSync } from './DesktopSync';

describe('DesktopSync', () => {
  it('default kosong tanpa sumber file', () => {
    render(<DesktopSync role="admin" />);
    expect(
      screen.getByText(/belum ada sumber file/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/0 File Read-Only/i)).toBeInTheDocument();
  });

  it('staff tidak dapat mengubah izin sumber lokal', () => {
    render(<DesktopSync role="staff" />);
    expect(
      screen.getByText(/hanya owner dan admin yang dapat mengubah izin sumber lokal/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /tambah folder/i }),
    ).toBeDisabled();
  });

  it('owner dan admin dapat menambah folder', () => {
    render(<DesktopSync role="owner" />);
    expect(
      screen.getByRole('button', { name: /tambah folder/i }),
    ).toBeEnabled();
  });

  it('memuat folder tersimpan dari localStorage', async () => {
    localStorage.setItem(
      'bisa.local.sources',
      JSON.stringify([
        {
          id: 1,
          folder: 'C:/BISA/pos/',
          file_name: 'kasir.db',
          file_path: 'C:/BISA/pos/kasir.db',
          enabled: true,
        },
      ]),
    );
    render(<DesktopSync role="admin" />);
    expect((await screen.findAllByText('kasir.db')).length).toBeGreaterThan(0);
    localStorage.removeItem('bisa.local.sources');
  });
});
