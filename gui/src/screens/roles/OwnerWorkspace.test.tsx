import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createInvitationRequest,
  listInvitationsRequest,
  listJoinRequestsRequest,
  listUsersRequest,
  reviewJoinRequestRequest,
  type JoinRequest,
} from '@/lib/api';
import { OwnerWorkspace } from './OwnerWorkspace';

vi.mock('@/lib/api', async (importOriginal) => {
  const asli = await importOriginal<typeof import('@/lib/api')>();
  return {
    ...asli,
    listUsersRequest: vi.fn(),
    listInvitationsRequest: vi.fn(),
    listJoinRequestsRequest: vi.fn(),
    createInvitationRequest: vi.fn(),
    reviewJoinRequestRequest: vi.fn(),
  };
});

const permintaanBaru: JoinRequest = {
  id: 'jr-1',
  user_id: 'u2',
  invite_id: 'inv-1',
  name: 'Siti Aminah',
  email: 'siti@warung.id',
  status: 'pending',
  requested_at: '2026-12-31T05:00:00.000Z',
};

describe('OwnerWorkspace', () => {
  beforeEach(() => {
    vi.mocked(listUsersRequest).mockReset().mockResolvedValue([]);
    vi.mocked(listInvitationsRequest).mockReset().mockResolvedValue([]);
    vi.mocked(listJoinRequestsRequest).mockReset().mockResolvedValue([]);
    vi.mocked(createInvitationRequest).mockReset();
    vi.mocked(reviewJoinRequestRequest).mockReset();
  });

  it('menampilkan permintaan bergabung baru tanpa perlu pindah halaman', async () => {
    render(<OwnerWorkspace namaUsaha="Warung Nyata" />);

    await waitFor(() => expect(listJoinRequestsRequest).toHaveBeenCalled());
    expect(screen.getByText('semua sudah ditinjau')).toBeInTheDocument();

    vi.mocked(listJoinRequestsRequest).mockResolvedValue([permintaanBaru]);

    act(() => {
      window.dispatchEvent(new Event('focus'));
    });

    expect(await screen.findByText('Siti Aminah')).toBeInTheDocument();
    expect(
      screen.getAllByText(/staf menunggu persetujuan bergabung/i).length,
    ).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'Setujui' })).toBeEnabled();
  });

  it('persetujuan gabung staf wajib PIN Owner 4 digit', async () => {
    const user = userEvent.setup();
    vi.mocked(listJoinRequestsRequest).mockResolvedValue([permintaanBaru]);
    render(<OwnerWorkspace namaUsaha="Warung Nyata" />);

    const tombolSetujui = await screen.findByRole('button', { name: 'Setujui' });
    await user.click(tombolSetujui);
    expect(
      screen.getByText(/konfirmasi setujui staf/i),
    ).toBeInTheDocument();
    expect(reviewJoinRequestRequest).not.toHaveBeenCalled();

    const pin = screen.getByLabelText(/pin owner \(4 digit\)/i);
    await user.type(pin, '99');
    expect(
      screen.getByRole('button', { name: /setujui permintaan/i }),
    ).toBeDisabled();

    await user.type(pin, '21');
    vi.mocked(reviewJoinRequestRequest).mockResolvedValueOnce({
      ...permintaanBaru,
      status: 'approved',
    });
    vi.mocked(listJoinRequestsRequest).mockResolvedValue([]);
    await user.click(
      screen.getByRole('button', { name: /setujui permintaan/i }),
    );
    await waitFor(() =>
      expect(reviewJoinRequestRequest).toHaveBeenCalledWith('jr-1', 'approve'),
    );
  });
});
