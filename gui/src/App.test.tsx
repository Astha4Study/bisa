import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('App flow', () => {
  it('login → pilih peran → workspace', async () => {
    const user = userEvent.setup();
    render(<App />);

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

    expect(
      screen.getByRole('heading', { name: /warung bakso berkah/i }),
    ).toBeInTheDocument();
  });
});
