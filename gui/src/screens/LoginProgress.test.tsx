import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { LoginProgress, type LoginStep } from './LoginProgress';

describe('LoginProgress alur login ala Docker Desktop', () => {
  it('menampilkan langkah aktif, persen progres, dan judul sesuai tahap', () => {
    const { rerender } = render(
      <LoginProgress onCancel={vi.fn()} onOpenAgain={vi.fn()} step="membuka" />,
    );
    expect(
      screen.getByRole('heading', { name: /membuka halaman login/i }),
    ).toBeInTheDocument();
    expect(screen.getByText('Langkah 1 dari 4')).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '25');

    const tahap: { step: LoginStep; judul: RegExp; persen: string }[] = [
      { step: 'menunggu', judul: /menunggu login di browser/i, persen: '50' },
      { step: 'memverifikasi', judul: /memverifikasi sesi/i, persen: '75' },
      { step: 'terhubung', judul: /terhubung ke akun/i, persen: '100' },
    ];
    for (const t of tahap) {
      rerender(
        <LoginProgress
          onCancel={vi.fn()}
          onOpenAgain={vi.fn()}
          step={t.step}
        />,
      );
      expect(screen.getByRole('heading', { name: t.judul })).toBeInTheDocument();
      expect(screen.getByRole('progressbar')).toHaveAttribute(
        'aria-valuenow',
        t.persen,
      );
    }
  });

  it('menampilkan galat dan memanggil aksi buka ulang / batal', async () => {
    const user = userEvent.setup();
    const onOpenAgain = vi.fn();
    const onCancel = vi.fn();
    render(
      <LoginProgress
        galat="Token login tidak valid."
        onCancel={onCancel}
        onOpenAgain={onOpenAgain}
        step="menunggu"
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Token login tidak valid.',
    );
    await user.click(
      screen.getByRole('button', { name: /buka ulang halaman login/i }),
    );
    await user.click(screen.getByRole('button', { name: /batalkan/i }));
    expect(onOpenAgain).toHaveBeenCalledTimes(1);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
