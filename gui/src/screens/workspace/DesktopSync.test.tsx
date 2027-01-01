import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DesktopSync } from './DesktopSync';

const mocks = vi.hoisted(() => ({
  open: vi.fn(),
  invoke: vi.fn(),
  listDesktopSourcesRequest: vi.fn(),
  listDesktopLogsRequest: vi.fn(),
  syncDesktopSourcesRequest: vi.fn(),
}));
vi.mock('@tauri-apps/plugin-dialog', () => ({ open: mocks.open }));
vi.mock('@tauri-apps/api/core', () => ({ invoke: mocks.invoke }));
vi.mock('@/lib/api', async (importOriginal) => {
  const asli = await importOriginal<typeof import('@/lib/api')>();
  return {
    ...asli,
    listDesktopSourcesRequest: () => mocks.listDesktopSourcesRequest(),
    listDesktopLogsRequest: () => mocks.listDesktopLogsRequest(),
    syncDesktopSourcesRequest: (sources: unknown) =>
      mocks.syncDesktopSourcesRequest(sources),
  };
});

describe('DesktopSync', () => {
  beforeEach(() => {
    localStorage.clear();
    mocks.open.mockReset();
    mocks.invoke.mockReset().mockResolvedValue(undefined);
    mocks.listDesktopSourcesRequest.mockReset().mockResolvedValue([]);
    mocks.listDesktopLogsRequest.mockReset().mockResolvedValue([]);
    mocks.syncDesktopSourcesRequest.mockReset().mockResolvedValue(undefined);
  });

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

  it('sumber terkoneksi tanpa log tidak membuat baris log palsu', async () => {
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
    expect(
      await screen.findByText('Belum ada log sinkronisasi.'),
    ).toBeInTheDocument();
    expect(screen.queryByText('Sumber terhubung')).toBeNull();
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

  it('menarik sumber dan log dari server agar data web muncul di GUI', async () => {
    localStorage.setItem('bisa.session.token', 'tok-test');
    mocks.listDesktopSourcesRequest.mockResolvedValueOnce([
      {
        id: 'srv-1',
        folder: 'C:\\Web\\',
        file_name: 'dari_web.xlsx',
        file_path: 'C:\\Web\\dari_web.xlsx',
        kind: 'Rekap Excel',
        schema: 'Sheet1',
        rows: 12,
        enabled: true,
        updated_at: '2026-12-31T09:00:00Z',
      },
    ]);
    mocks.listDesktopLogsRequest.mockResolvedValueOnce([
      {
        id: 'log-1',
        source: 'dari_web.xlsx',
        folder: 'C:\\Web\\',
        change: 'Sinkron dari web',
        detail: 'Dikirim perangkat lain',
        status: 'Berhasil',
        duration_ms: 9,
        size_bytes: 2048,
        created_at: '2026-12-31T09:30:00Z',
      },
    ]);

    render(<DesktopSync role="owner" />);

    expect(
      (await screen.findAllByText('dari_web.xlsx')).length,
    ).toBeGreaterThan(0);
    expect(await screen.findByText('Sinkron dari web')).toBeInTheDocument();
    expect(mocks.listDesktopSourcesRequest).toHaveBeenCalled();
    expect(mocks.listDesktopLogsRequest).toHaveBeenCalled();
  });

  it('menggabungkan izin sumber dari server untuk sumber lokal yang sama', async () => {
    localStorage.setItem('bisa.session.token', 'tok-test');
    localStorage.setItem(
      'bisa.local.sources',
      JSON.stringify([
        {
          id: 7,
          folder: 'C:\\Data\\',
          file_name: 'kasir.db',
          file_path: 'C:\\Data\\kasir.db',
          enabled: true,
        },
      ]),
    );
    mocks.listDesktopSourcesRequest.mockResolvedValueOnce([
      {
        id: 'srv-7',
        folder: 'C:\\Data\\',
        file_name: 'kasir.db',
        file_path: 'C:\\Data\\kasir.db',
        kind: 'Database SQLite',
        schema: 'tbl_transaksi',
        rows: 99,
        enabled: false,
        updated_at: '2026-12-31T09:00:00Z',
      },
    ]);

    render(<DesktopSync role="owner" />);

    await waitFor(() =>
      expect(screen.getByLabelText('kasir.db')).not.toBeChecked(),
    );
  });

  it('mempertahankan jenis database dari server saat ditampilkan dan di-toggle', async () => {
    localStorage.setItem('bisa.session.token', 'tok-test');
    mocks.listDesktopSourcesRequest.mockResolvedValueOnce([
      {
        id: 'srv-db-1',
        folder: 'localhost:3306',
        file_name: 'toko_uji',
        file_path: 'mysql://localhost:3306/toko_uji',
        kind: 'Database MySQL',
        schema: 'toko_uji',
        rows: 0,
        enabled: true,
        updated_at: '2026-12-31T09:00:00Z',
      },
    ]);
    const user = userEvent.setup();

    render(<DesktopSync role="owner" />);

    expect(
      (await screen.findAllByText('Database MySQL')).length,
    ).toBeGreaterThan(0);
    const checkbox = await screen.findByLabelText('toko_uji');
    expect(checkbox).toBeChecked();

    await user.click(checkbox);

    await waitFor(() =>
      expect(mocks.syncDesktopSourcesRequest).toHaveBeenCalledWith([
        expect.objectContaining({
          id: 'srv-db-1',
          kind: 'Database MySQL',
          enabled: false,
        }),
      ]),
    );
  });

  it('sinkron otomatis tiap 30 detik saat berjalan di Tauri', async () => {
    (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__ = {};
    vi.useFakeTimers();
    try {
      render(<DesktopSync role="owner" />);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(29_000);
      });
      expect(mocks.invoke).not.toHaveBeenCalledWith('sinkronkan_sumber');
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1_000);
      });
      expect(mocks.invoke).toHaveBeenCalledWith('sinkronkan_sumber');
    } finally {
      vi.useRealTimers();
      delete (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__;
    }
  });
});
