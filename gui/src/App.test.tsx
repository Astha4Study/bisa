import { render, screen } from '@testing-library/react';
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
    expect(
      screen.queryByRole('button', { name: /^masuk$/i }),
    ).not.toBeInTheDocument();
  });
});
