import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DesktopSync } from './DesktopSync';

const mocks = vi.hoisted(() => ({
  open: vi.fn(),
  invoke: vi.fn(),
}));
vi.mock('@tauri-apps/plugin-dialog', () => ({ open: mocks.open }));
vi.mock('@tauri-apps/api/core', () => ({ invoke: mocks.invoke }));

describe('DesktopSync', () => {
  it('default kosong tanpa sumber file', () => {
    render(<DesktopSync role="owner" />);
    expect(
      screen.getByText(/belum ada sumber file/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/0 File Read-Only/i)).toBeInTheDocument();
    expect(screen.getByText('0 baris')).toBeInTheDocument();
    expect(screen.getByText('0 sumber file aktif')).toBeInTheDocument();
  });

  it('filter log memakai sumber unik dari log nyata dan menyaring baris', async () => {
    localStorage.setItem(
      'bisa.desktop.syncLogs',
      JSON.stringify([
        {
          id: 1,
          source: 'kasir.db',
          folder: 'C:\\BISA\\pos\\',
          perubahan: '+14 struk transaksi baru',
          detail: 'Sinkronisasi manual',
          status: 'Berhasil',
          durasi_ms: 14,
          ukuran_bytes: 43008,
          created_at: '2026-12-24 19:44:00',
        },
        {
          id: 2,
          source: 'laporan_penjualan.xlsx',
          folder: 'D:\\Toko\\Rekap\\',
          perubahan: 'Pembaruan stok daging & mie',
          detail: 'Sinkronisasi manual',
          status: 'Menunggu Gate',
          durasi_ms: 28,
          ukuran_bytes: 120832,
          created_at: '2026-12-24 19:30:00',
        },
      ]),
    );
    const user = userEvent.setup();
    render(<DesktopSync role="owner" />);
    expect(
      await screen.findByRole('option', { name: 'Semua Sumber (2)' }),
    ).toBeInTheDocument();
    await user.selectOptions(
      screen.getByLabelText(/filter log berdasarkan sumber database/i),
      'laporan_penjualan.xlsx',
    );
    expect(
      screen.getByText('Pembaruan stok daging & mie'),
    ).toBeInTheDocument();
    expect(screen.queryByText('+14 struk transaksi baru')).toBeNull();
    localStorage.removeItem('bisa.desktop.syncLogs');
  });

  it('menampilkan state kosong log saat belum ada sinkronisasi', async () => {
    localStorage.removeItem('bisa.desktop.syncLogs');
    localStorage.removeItem('bisa.local.sources');
    render(<DesktopSync role="owner" />);
    expect(
      await screen.findByText('Belum ada log sinkronisasi.'),
    ).toBeInTheDocument();
  });

  it('log kosong diisi dari sumber yang terkoneksi', async () => {
    localStorage.removeItem('bisa.desktop.syncLogs');
    localStorage.setItem(
      'bisa.local.sources',
      JSON.stringify([
        {
          id: 7,
          folder: 'C:\\Data\\',
          file_name: 'data_penjualan.xlsx',
          file_path: 'C:\\Data\\data_penjualan.xlsx',
          enabled: true,
          schema: 'Sheet: Harian, Stok',
          rows: 24,
        },
      ]),
    );
    render(<DesktopSync role="owner" />);
    expect(await screen.findByText('Sumber terhubung')).toBeInTheDocument();
    expect(screen.getByText(/Sheet: Harian, Stok.*24 baris/i)).toBeInTheDocument();
    expect(screen.queryByText('Belum ada log sinkronisasi.')).toBeNull();
    localStorage.removeItem('bisa.local.sources');
  });

  it('staff tidak dapat mengubah izin sumber lokal', () => {
    render(<DesktopSync role="staff" />);
    expect(
      screen.getByText(/hanya owner yang dapat mengubah izin sumber lokal/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /tambah folder/i }),
    ).toBeDisabled();
  });

  it('owner dapat menambah folder', () => {
    render(<DesktopSync role="owner" />);
    expect(
      screen.getByRole('button', { name: /tambah folder/i }),
    ).toBeEnabled();
  });

  it('path folder terkunci dan pilih file multi hanya menyimpan file dicentang', async () => {
    localStorage.removeItem('bisa.local.sources');
    mocks.open.mockResolvedValue([
      'C:\\Data\\kasir.db',
      'C:\\Data\\penjualan.csv',
      'C:\\Data\\laporan.xlsx',
      'C:\\Data\\catatan.txt',
    ]);
    mocks.invoke.mockResolvedValue(undefined);
    const user = userEvent.setup();
    render(<DesktopSync role="owner" />);
    await user.click(screen.getByRole('button', { name: /tambah folder/i }));
    const pathInput = screen.getByLabelText(/path folder windows/i);
    expect(pathInput).toHaveAttribute('readonly');
    await user.click(screen.getByRole('button', { name: /pilih file/i }));
    expect(await screen.findByLabelText('kasir.db')).toBeInTheDocument();
    expect(screen.getByLabelText('laporan.xlsx')).toBeInTheDocument();
    expect(screen.queryByLabelText('catatan.txt')).toBeNull();
    expect(pathInput).toHaveValue('C:\\Data\\');
    expect(mocks.open).toHaveBeenCalledWith(
      expect.objectContaining({ multiple: true }),
    );
    await user.click(screen.getByLabelText('laporan.xlsx'));
    await user.click(screen.getByRole('button', { name: /^simpan$/i }));
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: /^simpan$/i })).toBeNull(),
    );
    expect((await screen.findAllByText('kasir.db')).length).toBeGreaterThan(0);
    expect(screen.getAllByText('penjualan.csv').length).toBeGreaterThan(0);
    expect(screen.queryByText('laporan.xlsx')).toBeNull();
    localStorage.removeItem('bisa.local.sources');
  });

  it('menampilkan perangkat dan terakhir sinkron dinamis tanpa nama file exe', () => {
    localStorage.setItem(
      'bisa.desktop.lastSync',
      String(Date.now() - 5 * 60 * 1000),
    );
    render(<DesktopSync role="owner" />);
    expect(screen.queryByText(/BISA_Desktop_v1\.0\.2\.exe/)).toBeNull();
    expect(screen.getByText(/Perangkat Terhubung/i)).toBeInTheDocument();
    expect(screen.getByText(/Terakhir sinkron: 5 menit lalu/i)).toBeInTheDocument();
    localStorage.removeItem('bisa.desktop.lastSync');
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
    render(<DesktopSync role="owner" />);
    expect((await screen.findAllByText('kasir.db')).length).toBeGreaterThan(0);
    localStorage.removeItem('bisa.local.sources');
  });
});
