import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createInvitationRequest,
  deleteUserRequest,
  listDevicesRequest,
  listInvitationsRequest,
  listJoinRequestsRequest,
  listUsersRequest,
  revokeDeviceRequest,
  updateStoreProfileRequest,
  updateUserRequest,
} from '@/lib/api';
import { Policy } from './Policy';

vi.mock('@/lib/api', async (importOriginal) => {
  const asli = await importOriginal<typeof import('@/lib/api')>();
  return {
    ...asli,
    listUsersRequest: vi.fn(),
    listInvitationsRequest: vi.fn(),
    listJoinRequestsRequest: vi.fn(),
    createInvitationRequest: vi.fn(),
    reviewJoinRequestRequest: vi.fn(),
    listDevicesRequest: vi.fn(),
    revokeDeviceRequest: vi.fn(),
    updateStoreProfileRequest: vi.fn(),
    updateUserRequest: vi.fn(),
    deleteUserRequest: vi.fn(),
  };
});

const sesiOwner = {
  token: 'tok',
  user: { id: 'u1', email: 'budi@warung.id', name: 'Pak Budi', role: 'owner' },
  store: {
    id: 's1',
    name: 'Warung Nyata',
    slug: 'warung-nyata',
    type: 'ritel',
    address: 'Jl. Lama 1',
  },
  role: { name: 'owner' },
};

describe('Policy', () => {
  beforeEach(() => {
    vi.mocked(listUsersRequest).mockReset().mockResolvedValue([]);
    vi.mocked(listInvitationsRequest).mockReset().mockResolvedValue([]);
    vi.mocked(listJoinRequestsRequest).mockReset().mockResolvedValue([]);
    vi.mocked(createInvitationRequest).mockReset();
    vi.mocked(listDevicesRequest).mockReset();
    vi.mocked(revokeDeviceRequest).mockReset();
    vi.mocked(updateStoreProfileRequest).mockReset();
    vi.mocked(updateUserRequest).mockReset();
    vi.mocked(deleteUserRequest).mockReset();
  });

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

  it('owner dapat mengubah identitas usaha lewat API dan memperbarui sesi', async () => {
    const user = userEvent.setup();
    const onStoreUpdated = vi.fn();
    const storeBaru = {
      ...sesiOwner.store,
      name: 'Warung Baru',
      type: 'jasa',
      address: 'Jl. Baru 1',
    };
    vi.mocked(updateStoreProfileRequest).mockResolvedValueOnce(storeBaru);
    render(
      <Policy
        onStoreUpdated={onStoreUpdated}
        role="owner"
        session={sesiOwner}
      />,
    );

    await user.click(
      screen.getByRole('button', { name: /edit identitas/i }),
    );
    const nama = screen.getByLabelText(/nama usaha/i);
    const jenis = screen.getByLabelText(/jenis usaha/i);
    const alamat = screen.getByLabelText(/alamat/i);
    await user.clear(nama);
    await user.type(nama, 'Warung Baru');
    await user.clear(jenis);
    await user.type(jenis, 'jasa');
    await user.clear(alamat);
    await user.type(alamat, 'Jl. Baru 1');
    await user.click(
      screen.getByRole('button', { name: /simpan perubahan/i }),
    );

    await waitFor(() =>
      expect(updateStoreProfileRequest).toHaveBeenCalledWith({
        name: 'Warung Baru',
        type: 'jasa',
        address: 'Jl. Baru 1',
      }),
    );
    expect(onStoreUpdated).toHaveBeenCalledWith(storeBaru);
    expect(
      await screen.findByRole('heading', { name: 'Warung Baru' }),
    ).toBeInTheDocument();
  });

  it('owner dapat mengedit anggota staf lewat PUT /users/:id', async () => {
    vi.mocked(listUsersRequest).mockResolvedValueOnce([
      {
        id: 'u1',
        name: 'Pak Budi',
        email: 'budi@warung.id',
        role: 'owner',
        is_active: true,
      },
      {
        id: 'u2',
        name: 'Rina Kasir',
        email: 'rina@warung.id',
        role: 'staff',
        is_active: true,
      },
    ]);
    vi.mocked(updateUserRequest).mockResolvedValueOnce({
      id: 'u2',
      name: 'Rina Baru',
      email: 'rina.baru@warung.id',
      role: 'staff',
      is_active: true,
    });
    const user = userEvent.setup();
    render(<Policy role="owner" session={sesiOwner} />);
    expect(await screen.findByText('Rina Kasir')).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /edit rina kasir/i }),
    );
    const nama = screen.getByLabelText(/nama staf/i);
    const email = screen.getByLabelText(/email staf/i);
    const sandi = screen.getByLabelText(/kata sandi baru/i);
    await user.clear(nama);
    await user.type(nama, 'Rina Baru');
    await user.clear(email);
    await user.type(email, 'rina.baru@warung.id');
    await user.type(sandi, 'rahasia123');
    await user.click(
      screen.getByRole('button', { name: /simpan perubahan rina kasir/i }),
    );

    await waitFor(() =>
      expect(updateUserRequest).toHaveBeenCalledWith('u2', {
        name: 'Rina Baru',
        email: 'rina.baru@warung.id',
        password: 'rahasia123',
      }),
    );
    expect(await screen.findByText('Rina Baru')).toBeInTheDocument();
  });

  it('owner dapat menghapus anggota staf lewat DELETE /users/:id', async () => {
    vi.mocked(listUsersRequest).mockResolvedValueOnce([
      {
        id: 'u1',
        name: 'Pak Budi',
        email: 'budi@warung.id',
        role: 'owner',
        is_active: true,
      },
      {
        id: 'u2',
        name: 'Rina Kasir',
        email: 'rina@warung.id',
        role: 'staff',
        is_active: true,
      },
    ]);
    vi.mocked(deleteUserRequest).mockResolvedValueOnce(undefined);
    const user = userEvent.setup();
    render(<Policy role="owner" session={sesiOwner} />);
    expect(await screen.findByText('Rina Kasir')).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /hapus rina kasir/i }),
    );
    await user.click(
      screen.getByRole('button', { name: /ya, hapus rina kasir/i }),
    );

    await waitFor(() => expect(deleteUserRequest).toHaveBeenCalledWith('u2'));
    expect(screen.queryByText('Rina Kasir')).not.toBeInTheDocument();
  });

  it('owner dapat memutuskan sesi desktop aktif lalu keluar', async () => {
    vi.mocked(listDevicesRequest).mockResolvedValueOnce([
      {
        id: 'dev-1',
        device_name: 'Laptop Kasir',
        device_type: 'desktop',
        user_agent: 'BISA Desktop',
        ip_address: '127.0.0.1',
        created_at: '2026-12-31T08:00:00Z',
        last_seen_at: '2026-12-31T09:00:00Z',
        expires_at: '2027-01-30T08:00:00Z',
        current: true,
      },
    ]);
    vi.mocked(revokeDeviceRequest).mockResolvedValueOnce(undefined);
    const onLogout = vi.fn();
    const user = userEvent.setup();
    render(
      <Policy onLogout={onLogout} role="owner" session={sesiOwner} />,
    );

    await user.click(
      screen.getByRole('button', { name: /putuskan desktop/i }),
    );

    await waitFor(() =>
      expect(revokeDeviceRequest).toHaveBeenCalledWith('dev-1'),
    );
    expect(listDevicesRequest).toHaveBeenCalled();
    expect(onLogout).toHaveBeenCalled();
  });
});
