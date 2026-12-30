import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SegmentedMetrics } from './SegmentedMetrics';

describe('SegmentedMetrics', () => {
  it('menampilkan 4 segmen metrik dan membuka Approval Gate saat diklik', async () => {
    const onNavigate = vi.fn();
    render(<SegmentedMetrics onNavigate={onNavigate} />);

    expect(screen.getByText('1,284 tugas')).toBeInTheDocument();
    expect(screen.getByText('Rp 48.200')).toBeInTheDocument();
    expect(screen.getByText('3 Sumber')).toBeInTheDocument();
    expect(screen.getByText('2 Pending')).toBeInTheDocument();

    await userEvent.setup().click(
      screen.getByRole('button', { name: /validasi owner/i }),
    );
    expect(onNavigate).toHaveBeenCalledWith('approval-gate');
  });
});
