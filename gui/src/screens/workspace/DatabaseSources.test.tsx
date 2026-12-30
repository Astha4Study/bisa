import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DatabaseSources } from './DatabaseSources';

const mocks = vi.hoisted(() => ({
  invoke: vi.fn(),
  listDesktopSourcesRequest: vi.fn(),
  listDesktopLogsRequest: vi.fn(),
  syncDesktopSourcesRequest: vi.fn(),
}));

vi.mock('@tauri-apps/api/core', () => ({
  invoke: mocks.invoke,
}));
vi.mock('@/lib/api', async (importOriginal) => {
  const asli = await importOriginal<typeof import('@/lib/api')>();
  return {
    ...asli,
    listDesktopSourcesRequest: () => mocks.listDesktopSourcesRequest(),
    listDesktopLogsRequest: () => mocks.listDesktopLogsRequest(),
    syncDesktopSourcesRequest: (sources: unknown) =>
      mocks.syncDesktopSourcesRequest(sources),
  };
});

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
    mocks.listDesktopSourcesRequest.mockReset().mockResolvedValue([]);
    mocks.listDesktopLogsRequest.mockReset().mockResolvedValue([]);
    mocks.syncDesktopSourcesRequest.mockReset().mockResolvedValue(undefined);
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

  it('menampilkan sumber dan log dari server saat belum ada data lokal', async () => {
    localStorage.setItem('bisa.session.token', 'tok-test');
    mocks.listDesktopSourcesRequest.mockResolvedValueOnce([
      {
        id: 'srv-web',
        folder: 'C:\\Web\\',
        file_name: 'database_web.db',
        file_path: 'C:\\Web\\database_web.db',
        kind: 'Database SQLite',
        schema: 'tbl_web',
        rows: 12,
        enabled: true,
        updated_at: '2026-12-31T09:00:00Z',
      },
    ]);
    mocks.listDesktopLogsRequest.mockResolvedValueOnce([
      {
        id: 'log-web',
        source: 'database_web.db',
        folder: 'C:\\Web\\',
        change: 'Sinkron dari web',
        detail: 'Dikirim perangkat lain',
        status: 'Berhasil',
        duration_ms: 9,
        size_bytes: 2048,
        created_at: '2026-12-31T09:30:00Z',
      },
    ]);

    render(<DatabaseSources role="owner" onNavigate={vi.fn()} />);

    expect(await screen.findByText('database_web.db')).toBeInTheDocument();
    expect(screen.getByText(/tbl_web • 12 baris/i)).toBeInTheDocument();
    expect(mocks.listDesktopSourcesRequest).toHaveBeenCalled();
    expect(mocks.listDesktopLogsRequest).toHaveBeenCalled();
  });

  it('toggle sumber milik server hanya mengirim perubahan ke API desktop sync', async () => {
    localStorage.setItem('bisa.session.token', 'tok-test');
    mocks.listDesktopSourcesRequest.mockResolvedValueOnce([
      {
        id: 'srv-web',
        folder: 'C:\\Web\\',
        file_name: 'database_web.db',
        file_path: 'C:\\Web\\database_web.db',
        kind: 'Database SQLite',
        schema: 'tbl_web',
        rows: 12,
        enabled: true,
        updated_at: '2026-12-31T09:00:00Z',
      },
    ]);
    const user = userEvent.setup();
    render(<DatabaseSources role="owner" onNavigate={vi.fn()} />);

    const checkbox = await screen.findByRole('checkbox', {
      name: /database_web\.db/i,
    });
    await user.click(checkbox);

    await waitFor(() =>
      expect(mocks.syncDesktopSourcesRequest).toHaveBeenCalledWith([
        expect.objectContaining({
          id: 'srv-web',
          file_path: 'C:\\Web\\database_web.db',
          enabled: false,
        }),
      ]),
    );
    expect(mocks.invoke).not.toHaveBeenCalledWith(
      'set_source_enabled',
      expect.anything(),
    );
  });
});
