import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SelectRoleScreen } from './SelectRoleScreen';

describe('SelectRoleScreen', () => {
  it('menampilkan tiga kartu peran', () => {
    render(<SelectRoleScreen email="pakbudi@warung.id" onSuccess={vi.fn()} />);
    expect(screen.getByRole('button', { name: /admin/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /owner/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /staff/i })).toBeInTheDocument();
  });

  it('menampilkan form kontekstual Owner: Nama Usaha dan PIN Approval Owner', async () => {
    const user = userEvent.setup();
    render(<SelectRoleScreen email="pakbudi@warung.id" onSuccess={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /owner/i }));

    expect(screen.getByLabelText('Nama Usaha')).toBeInTheDocument();
    expect(screen.getByLabelText('PIN Approval Owner')).toBeInTheDocument();
  });

  it('menampilkan form kontekstual Staff: Kode Workspace dan Posisi Tugas', async () => {
    const user = userEvent.setup();
    render(<SelectRoleScreen email="pakbudi@warung.id" onSuccess={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /staff/i }));

    expect(screen.getByLabelText('Kode Workspace Owner')).toBeInTheDocument();
    expect(screen.getByLabelText('Posisi Tugas')).toBeInTheDocument();
  });

  it('menolak submit Owner dengan PIN kurang dari 4 digit', async () => {
    const user = userEvent.setup();
    const onSuccess = vi.fn();
    render(<SelectRoleScreen email="pakbudi@warung.id" onSuccess={onSuccess} />);

    await user.click(screen.getByRole('button', { name: /owner/i }));
    await user.type(screen.getByLabelText('Nama Usaha'), 'Warung Bakso Berkah');
    await user.type(screen.getByLabelText('PIN Approval Owner'), '12');
    await user.click(screen.getByRole('button', { name: /lanjut/i }));

    expect(screen.getByText('PIN harus 4 digit angka')).toBeInTheDocument();
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it('memanggil onSuccess dengan peran dan data setelah form valid', async () => {
    const user = userEvent.setup();
    const onSuccess = vi.fn();
    render(<SelectRoleScreen email="pakbudi@warung.id" onSuccess={onSuccess} />);

    await user.click(screen.getByRole('button', { name: /owner/i }));
    await user.type(screen.getByLabelText('Nama Usaha'), 'Warung Bakso Berkah');
    await user.type(screen.getByLabelText('PIN Approval Owner'), '4821');
    await user.click(screen.getByRole('button', { name: /lanjut/i }));

    expect(onSuccess).toHaveBeenCalledWith('owner', {
      namaUsaha: 'Warung Bakso Berkah',
      pin: '4821',
      posisi: undefined,
    });
  });
});
