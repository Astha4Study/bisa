import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('App flow', () => {
  it('langsung menampilkan halaman chat sebagai tamu tanpa login', () => {
    render(<App />);

    expect(
      screen.getByRole('heading', { name: /ada yang bisa bisa bantu/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: /masuk ke bisa desktop/i }),
    ).not.toBeInTheDocument();
  });

  it('tamu bisa membuka interface lalu masuk lewat tombol Masuk', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /approval gate/i }));
    expect(
      screen.getByRole('heading', { name: /gerbang otorisasi pin owner/i }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^masuk$/i }));
    expect(
      screen.getByRole('heading', { name: /masuk ke bisa desktop/i }),
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText('Email'), 'pakbudi@warung.id');
    await user.type(screen.getByLabelText('Kata sandi'), 'rahasia123');
    await user.click(screen.getByRole('button', { name: /^masuk$/i }));

    expect(
      screen.getByRole('heading', { name: /pilih peran/i }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /owner/i }));
    await user.type(screen.getByLabelText('Nama Usaha'), 'Warung Bakso Berkah');
    await user.type(screen.getByLabelText('PIN Approval Owner'), '4821');
    await user.click(screen.getByRole('button', { name: /lanjut/i }));

    expect(screen.getByText('Owner')).toBeInTheDocument();
  });
});
