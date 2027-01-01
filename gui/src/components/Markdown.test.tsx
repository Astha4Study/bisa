import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Markdown } from './Markdown';

describe('Markdown', () => {
  it('merender tabel markdown dengan header, sel, dan perataan', () => {
    const { container } = render(
      <Markdown
        text={[
          'Ringkasan penjualan:',
          '',
          '| Produk | Omzet | Stok |',
          '| :--- | ---: | :---: |',
          '| Bakso Urat | **Rp 1.200.000** | 12 |',
          '| Mie Ayam | Rp 900.000 | `habis` |',
        ].join('\n')}
      />,
    );
    const table = container.querySelector('table');
    expect(table).not.toBeNull();
    expect(screen.getByRole('columnheader', { name: 'Produk' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Omzet' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Rp 1.200.000' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'habis' })).toBeInTheDocument();
    expect(screen.queryByText(/\| :--- \|/)).not.toBeInTheDocument();
    const omzetHeader = screen.getByRole('columnheader', { name: 'Omzet' });
    expect(omzetHeader.className).toContain('text-right');
    expect(screen.getByRole('columnheader', { name: 'Stok' }).className).toContain('text-center');
  });

  it('mempertahankan pipe di dalam inline code pada sel tabel', () => {
    render(
      <Markdown
        text={['| Ekspresi | Arti |', '| --- | --- |', '| `a | b` | atau |'].join('\n')}
      />,
    );
    expect(screen.getByText('a | b')).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'atau' })).toBeInTheDocument();
  });

  it('merender blockquote, garis pemisah, coret, dan menolak tautan berbahaya', () => {
    const { container } = render(
      <Markdown
        text={[
          '> Catatan penting',
          '',
          '---',
          '',
          'Nilai ~~lama~~ baru dan [aman](https://example.com) [bahaya](javascript:alert(1))',
        ].join('\n')}
      />,
    );
    expect(container.querySelector('blockquote')).not.toBeNull();
    expect(container.querySelector('hr')).not.toBeNull();
    expect(container.querySelector('del')?.textContent).toBe('lama');
    const aman = screen.getByRole('link', { name: 'aman' });
    expect(aman).toHaveAttribute('href', 'https://example.com');
    expect(screen.queryByRole('link', { name: 'bahaya' })).not.toBeInTheDocument();
  });
});
