import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Workspace } from './Workspace';

describe('Workspace', () => {
  it('menampilkan sidebar dengan grup menu dan peran aktif', () => {
    render(<Workspace role="owner" namaUsaha="Warung Bakso Berkah" />);
    expect(screen.getByText('Workspace')).toBeInTheDocument();
    expect(screen.getByText('Operasional')).toBeInTheDocument();
    expect(screen.getByText('Pengaturan')).toBeInTheDocument();
    expect(screen.getByText('Owner')).toBeInTheDocument();
  });

  it('navigasi sidebar memindahkan halaman aktif', async () => {
    const user = userEvent.setup();
    render(<Workspace role="owner" namaUsaha="Warung Bakso Berkah" />);

    await user.click(screen.getByRole('button', { name: /approval gate/i }));

    expect(
      screen.getByRole('heading', { name: /gerbang otorisasi pin owner/i }),
    ).toBeInTheDocument();
  });

  it('menampilkan Overview & Usage dengan goal input pada halaman awal', () => {
    render(<Workspace role="owner" namaUsaha="Warung Bakso Berkah" />);
    expect(
      screen.getByRole('heading', { name: /warung bakso berkah/i }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/tujuan operasional/i)).toBeInTheDocument();
  });
});
