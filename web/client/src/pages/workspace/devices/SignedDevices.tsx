import { GlobeIcon, LogOutIcon, MonitorSmartphoneIcon, RefreshCwIcon } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { listDevices, revokeDevice, type SignedDevice } from '@/lib/auth';

function formatWaktu(value: string): string {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function namaPerangkat(device: SignedDevice): string {
  if (device.device_name) return device.device_name;
  return device.device_type === 'desktop' ? 'BISA Desktop' : 'Browser Web';
}

export default function SignedDevices() {
  const [devices, setDevices] = useState<SignedDevice[]>([]);
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState<string | null>(null);
  const [memproses, setMemproses] = useState<string | null>(null);

  const muat = useCallback(async () => {
    setMemuat(true);
    setGalat(null);
    try {
      setDevices(await listDevices());
    } catch {
      setGalat('Gagal memuat daftar perangkat.');
    } finally {
      setMemuat(false);
    }
  }, []);

  useEffect(() => {
    void muat();
  }, [muat]);

  async function keluarkan(id: string) {
    setMemproses(id);
    setGalat(null);
    try {
      await revokeDevice(id);
      await muat();
    } catch {
      setGalat('Gagal mengeluarkan perangkat. Coba lagi.');
    } finally {
      setMemproses(null);
    }
  }

  return (
    <section className="flex flex-col rounded-lg border bg-card shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4 lg:px-6">
        <div className="flex items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-md border bg-muted/40">
            <MonitorSmartphoneIcon className="size-5 text-muted-foreground" />
          </div>
          <div className="flex flex-col">
            <h1 className="font-title text-base font-semibold tracking-tight text-foreground">
              Perangkat Masuk
            </h1>
            <span className="font-sans text-xs text-muted-foreground">
              Perangkat yang sedang masuk ke akun BISA Anda, termasuk BISA Desktop.
            </span>
          </div>
        </div>
        <button
          className="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 font-sans text-xs text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:opacity-50"
          disabled={memuat}
          onClick={() => void muat()}
          type="button"
        >
          <RefreshCwIcon className="size-3.5" />
          Muat ulang
        </button>
      </div>

      {galat ? (
        <p
          className="border-b bg-red-50 px-5 py-2.5 font-sans text-xs text-red-700 dark:bg-red-950/40 dark:text-red-300 lg:px-6"
          role="alert"
        >
          {galat}
        </p>
      ) : null}

      <ul className="divide-y">
        {memuat && devices.length === 0 ? (
          <li className="px-5 py-6 font-sans text-sm text-muted-foreground lg:px-6">
            Memuat perangkat…
          </li>
        ) : null}
        {!memuat && devices.length === 0 ? (
          <li className="px-5 py-6 font-sans text-sm text-muted-foreground lg:px-6">
            Belum ada perangkat yang masuk.
          </li>
        ) : null}
        {devices.map((device) => {
          const desktop = device.device_type === 'desktop';
          return (
            <li
              className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 lg:px-6"
              key={device.id}
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-md border bg-muted/40">
                  {desktop ? (
                    <MonitorSmartphoneIcon className="size-4 text-muted-foreground" />
                  ) : (
                    <GlobeIcon className="size-4 text-muted-foreground" />
                  )}
                </div>
                <div className="flex min-w-0 flex-col gap-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate font-title text-sm font-semibold text-foreground">
                      {namaPerangkat(device)}
                    </span>
                    <span className="rounded-full border px-2 py-0.5 font-label text-[10px] text-muted-foreground">
                      {desktop ? 'Desktop' : 'Web'}
                    </span>
                    {device.current ? (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-label text-[10px] text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                        Perangkat ini
                      </span>
                    ) : null}
                  </div>
                  <span className="font-sans text-xs text-muted-foreground">
                    Masuk {formatWaktu(device.created_at)} · Terakhir aktif{' '}
                    {formatWaktu(device.last_seen_at)}
                    {device.ip_address ? ` · ${device.ip_address}` : ''}
                  </span>
                </div>
              </div>
              {device.current ? (
                <span className="font-label text-xs text-muted-foreground">
                  Sesi aktif sekarang
                </span>
              ) : (
                <button
                  className="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 font-sans text-xs text-red-600 transition hover:bg-red-50 disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-950/40"
                  disabled={memproses === device.id}
                  onClick={() => void keluarkan(device.id)}
                  type="button"
                >
                  <LogOutIcon className="size-3.5" />
                  {memproses === device.id ? 'Mengeluarkan…' : 'Keluarkan'}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
