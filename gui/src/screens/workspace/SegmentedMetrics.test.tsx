import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { OverviewData } from '@/lib/api';
import { SegmentedMetrics } from './SegmentedMetrics';

const data: OverviewData = {
  range: '7d',
  timezone: 'Asia/Jakarta',
  generated_at: '2027-01-01T06:00:00Z',
  summary: {
    requests: 1284,
    errors: 12,
    tokens_in: 240000,
    tokens_out: 80000,
    tokens_total: 320000,
    cost_idr: 48200,
    avg_requests_per_day: 183.4,
    avg_cost_per_day: 6885.71,
    previous: {
      requests: 1126,
      tokens_in: 200000,
      tokens_out: 70000,
      tokens_total: 270000,
      cost_idr: 42000,
    },
  },
  daily: [
    { date: '2026-12-26', requests: 128, errors: 1, tokens_in: 24000, tokens_out: 8000, tokens_total: 32000, cost_idr: 5000 },
    { date: '2026-12-27', requests: 160, errors: 2, tokens_in: 30000, tokens_out: 10000, tokens_total: 40000, cost_idr: 6000 },
  ],
  breakdown: [],
  desktop: { sources_total: 3, sources_active: 3, rows_total: 1821, last_sync_at: null },
  recent_activity: [],
};

describe('SegmentedMetrics', () => {
  it('menampilkan metrik nyata dari overview API', () => {
    render(<SegmentedMetrics data={data} />);

    expect(screen.getByText('1.284 panggilan')).toBeInTheDocument();
    expect(screen.getByText('Rp 48.200')).toBeInTheDocument();
    expect(screen.getByText('3 / 3 sumber')).toBeInTheDocument();
    expect(screen.getByText('99,1% berhasil')).toBeInTheDocument();
    expect(screen.getByText(/12 gagal dari 1.284 panggilan/)).toBeInTheDocument();
  });

  it('menandai panggilan tanpa harga model sebagai belum terhitung', () => {
    render(
      <SegmentedMetrics
        data={{
          ...data,
          summary: { ...data.summary, cost_idr: 1000, unpriced_requests: 2 },
        }}
      />,
    );

    expect(
      screen.getByText('Biaya belum mencakup 2 panggilan tanpa harga model.'),
    ).toBeInTheDocument();
  });

  it('menampilkan state kosong saat data belum tersedia', () => {
    render(<SegmentedMetrics data={null} />);

    expect(screen.getByText('0 panggilan')).toBeInTheDocument();
    expect(screen.getByText('Belum ada data')).toBeInTheDocument();
  });
});
