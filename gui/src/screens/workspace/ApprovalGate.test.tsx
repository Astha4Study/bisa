import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { ApprovalGate } from './ApprovalGate';

const TIKET_1 = 'Anomali diskon manual 85% pada struk #TRX-892';

describe('ApprovalGate', () => {
  it('menampilkan antrean tiket Approval Gate', () => {
    render(<ApprovalGate role="owner" />);
    expect(
      screen.getByRole('heading', { name: /gerbang otorisasi pin owner/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(TIKET_1)).toBeInTheDocument();
    expect(
      screen.getByText(/ajukan draf po restock daging sapi/i),
    ).toBeInTheDocument();
  });

  it('staff hanya dapat mengajukan, tombol keputusan dinonaktifkan', () => {
    render(<ApprovalGate role="staff" />);
    expect(
      screen.getByText(/hanya owner yang dapat mengambil keputusan/i),
    ).toBeInTheDocument();
    for (const name of [/setujui/i, /revisi/i, /tolak/i]) {
      expect(screen.getAllByRole('button', { name })[0]).toBeDisabled();
    }
  });

  it('owner dengan PIN valid dapat menyetujui tiket', async () => {
    const user = userEvent.setup();
    render(<ApprovalGate role="owner" />);

    await user.type(screen.getByLabelText('PIN Owner'), '4821');
    await user.click(screen.getAllByRole('button', { name: /setujui/i })[0]);

    expect(screen.getByText('Disetujui')).toBeInTheDocument();
  });

  it('menampilkan galat saat PIN tidak valid', async () => {
    const user = userEvent.setup();
    render(<ApprovalGate role="owner" />);

    await user.type(screen.getByLabelText('PIN Owner'), '12');
    await user.click(screen.getAllByRole('button', { name: /setujui/i })[0]);

    expect(screen.getByText('PIN Owner harus 4 digit')).toBeInTheDocument();
  });
});
