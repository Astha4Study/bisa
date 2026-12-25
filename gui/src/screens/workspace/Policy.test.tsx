import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Policy } from './Policy';

describe('Policy', () => {
  it('menampilkan aturan gate dan matriks hak akses', () => {
    render(<Policy role="owner" />);
    expect(screen.getByLabelText('Batas Diskon Kasir')).toHaveValue('20');
    expect(screen.getByLabelText('Batas Nilai PO Pemasok')).toHaveValue(
      '500000',
    );
    expect(screen.getByText('Owner (Pak Budi)')).toBeInTheDocument();
    expect(screen.getByText('Kasir Shift')).toBeInTheDocument();
  });

  it('owner dapat mengubah batas diskon kasir', async () => {
    const user = userEvent.setup();
    render(<Policy role="owner" />);
    const select = screen.getByLabelText('Batas Diskon Kasir');
    await user.selectOptions(select, '50');
    expect(select).toHaveValue('50');
  });

  it('staff tidak dapat mengubah policy', () => {
    render(<Policy role="staff" />);
    expect(
      screen.getByText(/hanya admin.*owner.*mengubah policy/i),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Batas Diskon Kasir')).toBeDisabled();
  });
});
