import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import {
  createInvitationRequest,
  listInvitationsRequest,
  listJoinRequestsRequest,
  listUsersRequest,
} from '@/lib/api';
import { Policy } from './Policy';

vi.mock('@/lib/api', () => ({
  listUsersRequest: vi.fn(),
  listInvitationsRequest: vi.fn(),
  listJoinRequestsRequest: vi.fn(),
  createInvitationRequest: vi.fn(),
  reviewJoinRequestRequest: vi.fn(),
}));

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
      screen.getByText(/hanya owner yang dapat mengubah policy/i),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Batas Diskon Kasir')).toBeDisabled();
  });

  it('menampilkan anggota asli dari API saat sesi terhubung', async () => {
    vi.mocked(listJoinRequestsRequest).mockResolvedValueOnce([]);
    vi.mocked(listUsersRequest).mockResolvedValueOnce([
      { id: 'u1', name: 'Pak Budi', email: 'budi@warung.id', role: 'owner', is_active: true },
      { id: 'u2', name: 'Rina Kasir', email: 'rina@warung.id', role: 'staff', is_active: true },
    ]);
    vi.mocked(listInvitationsRequest).mockResolvedValueOnce([]);
    render(
      <Policy
        role="owner"
        session={{
          token: 'tok',
          user: { id: 'u1', email: 'budi@warung.id', name: 'Pak Budi', role: 'owner' },
          store: { id: 's1', name: 'Warung Nyata', slug: 'warung-nyata' },
          role: { name: 'owner' },
        }}
      />,
    );
    expect(await screen.findByText(/Rina Kasir/)).toBeInTheDocument();
    expect(screen.getByText('Warung Nyata')).toBeInTheDocument();
  });

  it('Tambah Staff membuka baris email di bawah owner lalu mengirim undangan', async () => {
    vi.mocked(listJoinRequestsRequest).mockResolvedValueOnce([]);
    vi.mocked(listUsersRequest).mockResolvedValueOnce([
      { id: 'u1', name: 'Pak Budi', email: 'budi@warung.id', role: 'owner', is_active: true },
    ]);
    vi.mocked(listInvitationsRequest).mockResolvedValueOnce([]);
    vi.mocked(createInvitationRequest).mockResolvedValueOnce({
      id: 'inv1',
      email: 'sari@warung.id',
      permissions: ['stok', 'transaksi', 'tagihan'],
      expires_at: new Date(Date.now() + 86400000).toISOString(),
      email_sent: true,
    });
    const user = userEvent.setup();
    render(
      <Policy
        role="owner"
        session={{
          token: 'tok',
          user: { id: 'u1', email: 'budi@warung.id', name: 'Pak Budi', role: 'owner' },
          store: { id: 's1', name: 'Warung Nyata', slug: 'warung-nyata' },
          role: { name: 'owner' },
        }}
      />,
    );
    await user.click(screen.getByRole('button', { name: /tambah staff/i }));
    expect(screen.getByRole('button', { name: /batal/i })).toBeInTheDocument();
    await user.type(screen.getByLabelText(/email staf/i), 'sari@warung.id');
    await user.click(screen.getByRole('button', { name: /kirim undangan/i }));
    expect(createInvitationRequest).toHaveBeenCalledWith('sari@warung.id', [
      'stok',
      'transaksi',
      'tagihan',
    ]);
    expect(
      await screen.findByText(/undangan berhasil dikirim ke sari@warung.id/i),
    ).toBeInTheDocument();
  });
});
