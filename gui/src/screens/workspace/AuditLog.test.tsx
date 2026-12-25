import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { AuditLog } from './AuditLog';

describe('AuditLog', () => {
  it('owner melihat seluruh riwayat audit', () => {
    render(<AuditLog role="owner" />);
    expect(screen.getByText(/menahan struk #trx-892/i)).toBeInTheDocument();
    expect(
      screen.getByText(/draf po daging sapi/i),
    ).toBeInTheDocument();
  });

  it('staff hanya melihat log miliknya sendiri', () => {
    render(<AuditLog role="staff" />);
    expect(
      screen.getByText(/input tujuan: cek anomali penjualan/i),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/menahan struk #trx-892/i),
    ).not.toBeInTheDocument();
  });

  it('filter Ditahan menyaring baris audit', async () => {
    const user = userEvent.setup();
    render(<AuditLog role="owner" />);
    await user.click(screen.getByRole('button', { name: 'Ditahan' }));
    expect(screen.getByText(/menahan struk #trx-892/i)).toBeInTheDocument();
    expect(
      screen.queryByText(/input tujuan: cek anomali penjualan/i),
    ).not.toBeInTheDocument();
  });
});
