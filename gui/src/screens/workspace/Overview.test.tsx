import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ApiSession, OverviewData } from '@/lib/api';
import { Overview } from './Overview';

const mocks = vi.hoisted(() => ({
  overviewRequest: vi.fn(),
  listDesktopSourcesRequest: vi.fn(),
}));

vi.mock('@/lib/api', async (importOriginal) => {
  const asli = await importOriginal<typeof import('@/lib/api')>();
  return {
    ...asli,
    overviewRequest: (...args: unknown[]) => mocks.overviewRequest(...args),
    listDesktopSourcesRequest: () => mocks.listDesktopSourcesRequest(),
  };
});

const sesi: ApiSession = {
  token: 'tok-123',
  user: { id: 'u1', email: 'owner@example.com', name: 'Owner', role: 'owner' },
  store: { id: 's1', name: 'Warung Nyata', slug: 'warung-nyata' },
  role: { name: 'owner' },
};

function dataUntuk(range: '7d' | 'month' = '7d'): OverviewData {
  return {
    range,
    timezone: 'Asia/Jakarta',
    generated_at: '2027-01-01T06:00:00Z',
    summary: {
      requests: 12,
      errors: 1,
      tokens_in: 24000,
      tokens_out: 8000,
      tokens_total: 32000,
      cost_idr: 4820,
      avg_requests_per_day: 1.7,
      avg_cost_per_day: 688.57,
      previous: { requests: 10, tokens_in: 20000, tokens_out: 7000, tokens_total: 27000, cost_idr: 4200 },
    },
    daily: [
      { date: '2026-12-31', requests: 5, errors: 0, tokens_in: 10000, tokens_out: 3000, tokens_total: 13000, cost_idr: 2000 },
      { date: '2027-01-01', requests: 7, errors: 1, tokens_in: 14000, tokens_out: 5000, tokens_total: 19000, cost_idr: 2820 },
    ],
    breakdown: [
      { model: 'deepseek-chat', requests: 12, tokens_in: 24000, tokens_out: 8000, tokens_total: 32000, cost_idr: 4820 },
    ],
    desktop: {
      sources_total: 2,
      sources_active: 2,
      rows_total: 1821,
      last_sync_at: '2027-01-01T05:30:00Z',
    },
    recent_activity: [
      {
        id: 'log-1',
        type: 'sync',
        title: 'Sinkronisasi manual',
        detail: 'kasir.db • 120 baris terbaca',
        status: 'Berhasil',
        created_at: '2027-01-01T05:30:00Z',
      },
    ],
  };
}

describe('Overview & Usage GUI', () => {
  beforeEach(() => {
    localStorage.clear();
    mocks.overviewRequest.mockReset().mockResolvedValue(dataUntuk('7d'));
    mocks.listDesktopSourcesRequest.mockReset().mockResolvedValue([
      {
        id: 'src-1',
        folder: 'C:/toko',
        file_name: 'kasir.db',
        file_path: 'C:/toko/kasir.db',
        kind: 'sqlite',
        schema: 'tbl_transaksi',
        rows: 120,
        enabled: true,
        updated_at: '2027-01-01T05:30:00Z',
      },
    ]);
  });

  it('memuat data nyata dari API yang sama dengan web dan mengganti seluruh metrik mock', async () => {
    render(<Overview namaUsaha="Warung Nyata" role="owner" session={sesi} />);

    expect(mocks.overviewRequest).toHaveBeenCalledWith('7d');
    expect((await screen.findAllByText('Sinkronisasi manual')).length).toBeGreaterThan(0);
    expect(screen.getAllByText('12 panggilan').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Rp 4.820').length).toBeGreaterThan(0);
    expect(screen.getByText('7 hari terakhir')).toBeInTheDocument();
    expect(screen.queryByText(/Diperbarui/)).not.toBeInTheDocument();
    expect(screen.getAllByText('kasir.db • 120 baris terbaca').length).toBeGreaterThan(0);
    expect(await screen.findByText('kasir.db')).toBeInTheDocument();
    expect(mocks.listDesktopSourcesRequest).toHaveBeenCalled();
    expect(screen.getByText('Aktivitas Sinkronisasi Terbaru')).toBeInTheDocument();
    expect(screen.queryByText('1.284 tugas')).not.toBeInTheDocument();
    expect(screen.queryByText('Sinkron terakhir 16:30 WIB')).not.toBeInTheDocument();
  });

  it('mengganti rentang ke Bulan lewat menu titik tiga tanpa reload karena cache prefetch', async () => {
    mocks.overviewRequest.mockImplementation((range: '7d' | 'month') =>
      Promise.resolve(dataUntuk(range)),
    );
    const user = userEvent.setup();
    render(<Overview namaUsaha="Warung Nyata" role="owner" session={sesi} />);
    await screen.findAllByText('Sinkronisasi manual');
    await waitFor(() =>
      expect(mocks.overviewRequest).toHaveBeenCalledWith('month'),
    );
    expect(mocks.overviewRequest).toHaveBeenCalledTimes(2);

    await user.click(screen.getByRole('button', { name: /pilih rentang waktu penggunaan/i }));
    await user.click(await screen.findByRole('menuitem', { name: /^bulan$/i }));

    expect(
      await screen.findByText('Grafik Penggunaan Bulanan (Token AI)'),
    ).toBeInTheDocument();
    expect(screen.getByText('Januari–Desember')).toBeInTheDocument();
    expect(mocks.overviewRequest).toHaveBeenCalledTimes(2);
    expect(mocks.overviewRequest).not.toHaveBeenCalledWith('30d');
  });

  it('menampilkan galat dan tombol coba lagi saat API gagal', async () => {
    let gagal = true;
    mocks.overviewRequest.mockImplementation((range: '7d' | 'month') => {
      if (gagal) {
        gagal = false;
        return Promise.reject(new Error('Server sedang sibuk.'));
      }
      return Promise.resolve(dataUntuk(range));
    });
    const user = userEvent.setup();
    render(<Overview namaUsaha="Warung Nyata" role="owner" session={sesi} />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Server sedang sibuk.');
    expect(screen.queryByText('Sinkronisasi manual')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /coba lagi/i }));

    expect((await screen.findAllByText('Sinkronisasi manual')).length).toBeGreaterThan(0);
    expect(
      mocks.overviewRequest.mock.calls.filter(([r]) => r === '7d'),
    ).toHaveLength(2);
  });

  it('menampilkan pesan kosong yang jujur saat belum ada aktivitas atau sumber', async () => {
    mocks.listDesktopSourcesRequest.mockResolvedValue([]);
    mocks.overviewRequest.mockResolvedValue({
      ...dataUntuk('7d'),
      desktop: { sources_total: 0, sources_active: 0, rows_total: 0, last_sync_at: null },
      recent_activity: [],
    });
    render(<Overview namaUsaha="Warung Nyata" role="owner" session={sesi} />);

    expect(await screen.findByText('Belum ada aktivitas')).toBeInTheDocument();
    expect(
      screen.getByText('Riwayat akan muncul setelah BISA Desktop melakukan sinkronisasi pertama.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Belum ada sinkronisasi')).toBeInTheDocument();
    expect(await screen.findByText('Folder kosong')).toBeInTheDocument();
  });

  it('tombol kelola mengarah ke halaman desktop sync dan approval gate', async () => {
    const onNavigate = vi.fn();
    const user = userEvent.setup();
    render(
      <Overview
        namaUsaha="Warung Nyata"
        onNavigate={onNavigate}
        role="owner"
        session={sesi}
      />,
    );
    await screen.findAllByText('Sinkronisasi manual');

    await user.click(screen.getByRole('button', { name: /kelola sinkron/i }));
    await user.click(screen.getByRole('button', { name: /kelola folder & database/i }));
    await user.click(screen.getByRole('button', { name: /buka approval gate/i }));

    expect(onNavigate).toHaveBeenCalledWith('desktop-sync');
    expect(onNavigate).toHaveBeenCalledWith('approval-gate');
  });
});
