import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { WhatsAppCard, type WhatsAppPayload } from './WhatsAppCard';

function payload(overrides: Partial<WhatsAppPayload> = {}): WhatsAppPayload {
  return {
    status: 'ok',
    file: 'piutang.csv',
    total: 2,
    shown: 2,
    missing_number: 0,
    truncated: false,
    total_amount: 6270000,
    rows: [
      {
        nama: 'Ibu Sari',
        nomor: '6281234567890',
        nomor_display: '+6281234567890',
        referensi: 'INV-204',
        pesan: 'Halo Ibu Sari, faktur #INV-204 belum dibayar.',
        url: 'https://wa.me/6281234567890?text=Halo%20Ibu%20Sari%2C%20faktur%20%23INV-204%20belum%20dibayar.',
      },
      {
        nama: 'Pak Budi',
        nomor: '6281299998888',
        nomor_display: '+6281299998888',
        referensi: 'INV-205',
        pesan: 'Halo Pak Budi, faktur #INV-205 belum dibayar.',
        url: 'https://wa.me/6281299998888?text=Halo%20Pak%20Budi%2C%20faktur%20%23INV-205%20belum%20dibayar.',
      },
    ],
    ...overrides,
  };
}

describe('WhatsAppCard', () => {
  it('menampilkan kartu persetujuan ala k7 dengan total, contoh penerima, dan tombol aksi', () => {
    render(<WhatsAppCard data={payload()} />);
    expect(screen.getByText('Persetujuan Kirim WhatsApp')).toBeInTheDocument();
    expect(screen.getByText('2 Pelanggan • Total Rp 6.270.000')).toBeInTheDocument();
    expect(screen.getByText('Menunggu Persetujuan')).toBeInTheDocument();
    expect(screen.getByText('Contoh ke:')).toBeInTheDocument();
    expect(screen.getAllByText('Ibu Sari').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/\+6281234567890/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/#INV-204/).length).toBeGreaterThan(0);
    expect(screen.getByText('Otomatis tercatat di Audit Log')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /nanti \(approval gate\)/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^tolak$/i })).toBeInTheDocument();
    const kirim = screen.getByRole('link', { name: /setujui & kirim \(2\)/i });
    expect(kirim).toHaveAttribute(
      'href',
      'https://wa.me/6281234567890?text=Halo%20Ibu%20Sari%2C%20faktur%20%23INV-204%20belum%20dibayar.',
    );
    expect(kirim).toHaveAttribute('target', '_blank');
  });

  it('menampilkan tombol Kirim WhatsApp per penerima sejak awal tanpa mengubah status persetujuan', async () => {
    const user = userEvent.setup();
    render(<WhatsAppCard data={payload()} />);
    expect(screen.getByRole('link', { name: /setujui & kirim \(2\)/i })).toBeInTheDocument();
    const links = screen.getAllByRole('link', { name: /kirim whatsapp/i });
    expect(links).toHaveLength(2);
    expect(links[0]).toHaveAttribute(
      'href',
      'https://wa.me/6281234567890?text=Halo%20Ibu%20Sari%2C%20faktur%20%23INV-204%20belum%20dibayar.',
    );
    await user.click(links[0]);
    expect(screen.getByText('Menunggu Persetujuan')).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /kirim whatsapp/i })).toHaveLength(1);
  });

  it('tombol Nanti dan Tolak mengubah status kartu', async () => {
    const user = userEvent.setup();
    render(<WhatsAppCard data={payload()} />);
    await user.click(screen.getByRole('button', { name: /nanti \(approval gate\)/i }));
    expect(screen.getByText(/ditunda di approval gate/i)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /setujui & kirim/i })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /lanjutkan tinjau/i }));
    await user.click(screen.getByRole('button', { name: /^tolak$/i }));
    expect(screen.getByText('Ditolak')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /setujui & kirim/i })).not.toBeInTheDocument();
    expect(screen.getByText(/tidak ada pesan yang dikirim/i)).toBeInTheDocument();
  });

  it('Setujui & Kirim membuka wa.me, menandai terkirim, dan daftar penerima scrollable maks 10', async () => {
    const user = userEvent.setup();
    const rows = Array.from({ length: 12 }, (_, i) => ({
      nama: `Pelanggan ${i + 1}`,
      nomor: `62812000000${String(i + 1).padStart(2, '0')}`,
      nomor_display: `+62812000000${String(i + 1).padStart(2, '0')}`,
      referensi: `INV-${200 + i}`,
      pesan: `Halo ${i + 1}`,
      url: `https://wa.me/62812000000${String(i + 1).padStart(2, '0')}?text=Halo%20${i + 1}`,
    }));
    const { container } = render(
      <WhatsAppCard data={payload({ rows, total: 12, shown: 12 })} />,
    );
    const setujui = screen.getByRole('link', { name: /setujui & kirim \(12\)/i });
    await user.click(setujui);
    expect(screen.getByText(/disetujui/i)).toBeInTheDocument();
    expect(screen.getAllByText('Terkirim').length).toBeGreaterThan(0);
    const links = screen.getAllByRole('link', { name: /kirim whatsapp/i });
    expect(links).toHaveLength(9);
    expect(screen.queryByText('Pelanggan 11')).not.toBeInTheDocument();
    const list = container.querySelector('[data-wa-list]');
    expect(list?.className).toContain('overflow-y-auto');
    expect(list?.className).toContain('max-h-');
    await user.click(links[0]);
    expect(screen.getAllByRole('link', { name: /kirim whatsapp/i })).toHaveLength(8);
  });

  it('mengedit pesan dan memperbarui link wa.me', async () => {
    const user = userEvent.setup();
    render(<WhatsAppCard data={payload()} />);
    await user.click(screen.getByRole('button', { name: /edit/i }));
    const area = screen.getByLabelText(/pesan whatsapp/i);
    await user.clear(area);
    await user.type(area, 'Pesan baru');
    await user.click(screen.getByRole('button', { name: /simpan draf/i }));
    const link = screen.getByRole('link', { name: /setujui & kirim/i });
    expect(link).toHaveAttribute(
      'href',
      'https://wa.me/6281234567890?text=Pesan%20baru',
    );
  });

  it('menampilkan isi pesan baris per baris sesuai line break', () => {
    const pesan =
      'Halo Ibu Sari,\n\nJumlah utang: Rp1.000.000\nSudah dibayar: Rp150.000\nSisa utang: Rp850.000\nStatus: Belum Lunas';
    const { container } = render(
      <WhatsAppCard
        data={payload({
          rows: [
            {
              nama: 'Ibu Sari',
              nomor: '6281234567890',
              pesan,
              url: 'https://wa.me/6281234567890?text=Halo',
            },
          ],
          total: 1,
          shown: 1,
        })}
      />,
    );
    const isi = container.querySelector('[data-wa-message]');
    expect(isi?.textContent).toBe(`“${pesan}”`);
    expect(isi?.className).toContain('whitespace-pre-wrap');
  });

  it('menampilkan respon jelas saat tidak ada nomor WhatsApp', () => {
    render(
      <WhatsAppCard
        data={{
          status: 'no_number',
          message:
            'Tidak ditemukan nomor WhatsApp yang valid di pelanggan.csv. Pastikan ada kolom nomor WA/HP aktif.',
          rows: [],
        }}
      />,
    );
    expect(screen.getByText('Nomor WhatsApp tidak ditemukan')).toBeInTheDocument();
    expect(screen.getByText(/Tidak ditemukan nomor WhatsApp yang valid/)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /setujui & kirim/i })).not.toBeInTheDocument();
  });
});
