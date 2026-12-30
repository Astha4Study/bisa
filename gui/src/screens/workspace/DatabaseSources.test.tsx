import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DatabaseSources } from './DatabaseSources';

const mocks = vi.hoisted(() => ({
  invoke: vi.fn(),
}));

vi.mock('@tauri-apps/api/core', () => ({
  invoke: mocks.invoke,
}));

const sumberEngine = [
  {
    id: 11,
    folder: 'C:\\Data\\Toko\\',
    file_name: 'toko_baru.db',
    file_path: 'C:\\Data\\Toko\\toko_baru.db',
    enabled: true,
    schema: 'tbl_unik, tbl_stok',
    rows: 777,
  },
];

const logEngine = [
  {
    id: 31,
    source: 'toko_baru.db',
    folder: 'C:\\Data\\Toko\\',
    perubahan: 'Sinkronisasi manual',
    detail: 'tbl_unik, tbl_stok • 777 baris terbaca',
    status: 'Berhasil',
    durasi_ms: 18,
    ukuran_bytes: 2048,
    created_at: '2026-12-31 09:30:00',
  },
];

function aktifkanTauri() {
  Object.defineProperty(window, '__TAURI_INTERNALS__', {
    value: {},
    configurable: true,
  });
}

describe('DatabaseSources', () => {
  beforeEach(() => {
    mocks.invoke.mockReset();
    localStorage.clear();
    delete (window as unknown as { __TAURI_INTERNALS__?: unknown })
      .__TAURI_INTERNALS__;
  });

  it('memuat sumber dan metadata langsung dari engine Tauri', async () => {
    aktifkanTauri();
    mocks.invoke.mockImplementation(async (command: string) => {
      if (command === 'list_saved_sources') return sumberEngine;
      if (command === 'list_sync_logs') return logEngine;
      return undefined;
    });

    render(<DatabaseSources role="owner" onNavigate={vi.fn()} />);

    expect(await screen.findByText('toko_baru.db')).toBeInTheDocument();
    expect(
      screen.getByText(/tbl_unik, tbl_stok • 777 baris/i),
    ).toBeInTheDocument();
    expect(mocks.invoke).toHaveBeenCalledWith('list_saved_sources');
    expect(mocks.invoke).toHaveBeenCalledWith('list_sync_logs');
  });

  it('toggle sumber memanggil engine dan memperbarui status', async () => {
    aktifkanTauri();
    mocks.invoke.mockImplementation(async (command: string) => {
      if (command === 'list_saved_sources') return sumberEngine;
      if (command === 'list_sync_logs') return logEngine;
      if (command === 'set_source_enabled') return undefined;
      return undefined;
    });

    const user = userEvent.setup();
    render(<DatabaseSources role="owner" onNavigate={vi.fn()} />);

    const checkbox = await screen.findByRole('checkbox', {
      name: /toko_baru\.db/i,
    });
    await user.click(checkbox);

    await waitFor(() =>
      expect(mocks.invoke).toHaveBeenCalledWith('set_source_enabled', {
        id: 11,
        enabled: false,
      }),
    );
  });

  it('staff tidak dapat mengubah checkbox sumber', async () => {
    aktifkanTauri();
    mocks.invoke.mockImplementation(async (command: string) => {
      if (command === 'list_saved_sources') return sumberEngine;
      if (command === 'list_sync_logs') return logEngine;
      return undefined;
    });

    render(<DatabaseSources role="staff" onNavigate={vi.fn()} />);

    const checkbox = await screen.findByRole('checkbox', {
      name: /toko_baru\.db/i,
    });
    expect(checkbox).toBeDisabled();
  });

  it('menampilkan state kosong dan tetap membuka Desktop Sync', async () => {
    const onNavigate = vi.fn();
    render(<DatabaseSources role="owner" onNavigate={onNavigate} />);

    expect(
      await screen.findByText(/belum ada sumber database lokal/i),
    ).toBeInTheDocument();

    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: /kelola sumber/i }));
    expect(onNavigate).toHaveBeenCalledWith('desktop-sync');
  });
});
