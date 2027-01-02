import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { OverviewData } from '@/lib/api';
import { DailyUsage } from './DailyUsage';

const data: OverviewData = {
  range: '7d',
  timezone: 'Asia/Jakarta',
  generated_at: '2027-01-01T06:00:00Z',
  summary: {
    requests: 3,
    errors: 0,
    tokens_in: 1200,
    tokens_out: 800,
    tokens_total: 2000,
    cost_idr: 12,
    avg_requests_per_day: 0.4,
    avg_cost_per_day: 1.7,
    previous: { requests: 0, tokens_in: 0, tokens_out: 0, tokens_total: 0, cost_idr: 0 },
  },
  daily: [
    { date: '2026-12-31', requests: 1, errors: 0, tokens_in: 400, tokens_out: 200, tokens_total: 600, cost_idr: 3 },
    { date: '2027-01-01', requests: 2, errors: 0, tokens_in: 800, tokens_out: 600, tokens_total: 1400, cost_idr: 9 },
  ],
  breakdown: [
    { model: 'deepseek-chat', requests: 2, tokens_in: 800, tokens_out: 500, tokens_total: 1300, cost_idr: 8 },
    { model: 'glm-4-flash', requests: 1, tokens_in: 400, tokens_out: 300, tokens_total: 700, cost_idr: 4 },
  ],
  desktop: { sources_total: 0, sources_active: 0, rows_total: 0, last_sync_at: null },
  recent_activity: [],
};

describe('DailyUsage', () => {
  it('menampilkan legenda token masuk/keluar dan rincian per model dari API', () => {
    render(<DailyUsage data={data} />);

    expect(
      screen.getByText(/grafik penggunaan harian/i),
    ).toBeInTheDocument();
    expect(screen.getByText('Token Masuk')).toBeInTheDocument();
    expect(screen.getByText('Token Keluar')).toBeInTheDocument();
    expect(screen.getByText('deepseek-chat')).toBeInTheDocument();
    expect(screen.getByText('glm-4-flash')).toBeInTheDocument();
    expect(screen.getByText('1,3K tok')).toBeInTheDocument();
  });

  it('menandai model yang belum memiliki harga', () => {
    render(
      <DailyUsage
        data={{
          ...data,
          breakdown: [
            { ...data.breakdown[0], unpriced_requests: 2 },
          ],
        }}
      />,
    );

    expect(screen.getByText(/harga belum diatur/i)).toBeInTheDocument();
  });

  it('menampilkan pesan kosong saat belum ada pemakaian dengan grafik datar seperti web', () => {
    render(
      <DailyUsage
        data={{
          ...data,
          summary: { ...data.summary, requests: 0, tokens_total: 0 },
          daily: [],
          breakdown: [],
        }}
      />,
    );

    expect(screen.getByText(/belum ada pemakaian token/i)).toBeInTheDocument();
    expect(document.querySelector('.border-dashed')).toBeNull();
  });

  it('mode Bulan menampilkan grafik bulanan 6 bulan terakhir', () => {
    const kunciBulan = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
    })
      .format(new Date())
      .slice(0, 7);
    render(
      <DailyUsage
        data={{
          ...data,
          range: 'month',
          daily: [
            {
              date: `${kunciBulan}-01`,
              requests: 1,
              errors: 0,
              tokens_in: 400,
              tokens_out: 200,
              tokens_total: 600,
              cost_idr: 3,
            },
          ],
        }}
        onRangeChange={() => undefined}
        range="month"
      />,
    );

    expect(
      screen.getByText('Grafik Penggunaan Bulanan (Token AI)'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/per bulan \(6 bulan terakhir, WIB\)/i),
    ).toBeInTheDocument();
  });
});
