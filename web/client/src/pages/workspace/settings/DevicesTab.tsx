import { useNavigate } from '@tanstack/react-router';
import {
  GlobeIcon,
  LogOutIcon,
  MonitorSmartphoneIcon,
  Trash2Icon,
  TriangleAlertIcon,
} from 'lucide-react';
import { useState } from 'react';
import { ButtonDanger, ButtonSecondary } from '@/components/pixel-button';
import { SignedDeviceRowSkeleton } from '@/components/skeleton';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Switch } from '@/components/ui/switch';
import { logout, type SignedDevice } from '@/lib/auth';
import { cn } from '@/lib/utils';

const NOTIF_KEY = 'bisa.settings.notifikasi';

type PreferensiNotif = {
  loginBaru: boolean;
  tutupToko: boolean;
};

function bacaNotif(): PreferensiNotif {
  const bawaan: PreferensiNotif = { loginBaru: true, tutupToko: true };
  if (typeof window === 'undefined') return bawaan;
  try {
    const mentah = localStorage.getItem(NOTIF_KEY);
    if (!mentah) return bawaan;
    const data = JSON.parse(mentah) as Partial<PreferensiNotif>;
    return {
      loginBaru: data.loginBaru !== false,
      tutupToko: data.tutupToko !== false,
    };
  } catch {
    return bawaan;
  }
}

function tulisNotif(preferensi: PreferensiNotif) {
  try {
    localStorage.setItem(NOTIF_KEY, JSON.stringify(preferensi));
  } catch {
    // Preferensi tetap berlaku sampai halaman ditutup bila storage diblokir.
  }
}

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

export default function DevicesTab({
  devices,
  memuat,
  galat,
  memproses,
  onRefresh,
  onRevoke,
  onRevokeOthers,
}: {
  devices: SignedDevice[] | null;
  memuat: boolean;
  galat: string | null;
  memproses: string | null;
  onRefresh: () => void;
  onRevoke: (id: string) => void;
  onRevokeOthers: () => void;
}) {
  const navigate = useNavigate();
  const [notif, setNotif] = useState<PreferensiNotif>(bacaNotif);
  const [konfirmasiHapus, setKonfirmasiHapus] = useState(false);
  const [konfirmasiKeluar, setKonfirmasiKeluar] = useState(false);

  const perangkatLain = devices?.filter((device) => !device.current) ?? [];
  const sibuk = memuat || memproses !== null;

  async function keluar() {
    try {
      await logout();
    } catch {
      // Sesi lokal sudah dibersihkan oleh logout().
    }
    await navigate({ to: '/' });
  }

  function ubahNotif(next: Partial<PreferensiNotif>) {
    setNotif((sebelumnya) => {
      const gabungan = { ...sebelumnya, ...next };
      tulisNotif(gabungan);
      return gabungan;
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <section
        aria-label="Daftar perangkat yang sedang masuk"
        className="flex flex-col gap-4 rounded-lg border bg-card p-5 shadow-sm lg:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
          <div className="flex flex-col gap-0.5">
            <h3 className="font-title text-base font-semibold text-foreground">
              Perangkat Masuk (Sesi Aktif)
            </h3>
            <span className="font-sans text-sm text-muted-foreground">
              Pantau dan keluarkan perangkat yang tidak dikenal dari akun Anda
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ButtonSecondary
              className="gap-1.5"
              disabled={sibuk}
              onClick={() => setKonfirmasiKeluar(true)}
              type="button"
            >
              <LogOutIcon aria-hidden="true" className="size-4" />
              <span>Keluar dari Perangkat Ini</span>
            </ButtonSecondary>
            <ButtonDanger
              className="gap-1.5"
              disabled={sibuk || perangkatLain.length === 0}
              onClick={onRevokeOthers}
              type="button"
            >
              <LogOutIcon aria-hidden="true" className="size-4" />
              <span>
                {memproses === 'semua'
                  ? 'Mengeluarkan…'
                  : 'Keluarkan Perangkat Lain'}
              </span>
            </ButtonDanger>
          </div>
        </div>

        {galat ? (
          <div
            className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-red-300 bg-red-50 px-3 py-2 dark:border-red-900 dark:bg-red-950/40"
            role="alert"
          >
            <span className="font-sans text-xs text-red-700 dark:text-red-300">
              {galat}
            </span>
            <button
              className="rounded-sm border border-red-300 bg-card px-2.5 py-1 font-label text-xs text-red-700 transition-colors hover:bg-red-100 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950"
              onClick={onRefresh}
              type="button"
            >
              Coba lagi
            </button>
          </div>
        ) : null}

        <div className="divide-y">
          {memuat && devices === null ? (
            <>
              <SignedDeviceRowSkeleton />
              <SignedDeviceRowSkeleton />
            </>
          ) : null}

          {!memuat && devices !== null && devices.length === 0 ? (
            <p className="py-3 font-sans text-sm text-muted-foreground">
              Belum ada perangkat yang masuk.
            </p>
          ) : null}

          {!memuat && devices !== null
            ? devices.map((device) => {
                const desktop = device.device_type === 'desktop';
                const Ikon = desktop ? MonitorSmartphoneIcon : GlobeIcon;
                return (
                  <div
                    className="flex flex-wrap items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
                    key={device.id}
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <div
                        className={cn(
                          'flex size-10 shrink-0 items-center justify-center rounded-sm',
                          device.current
                            ? 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                            : 'border bg-muted/40 text-foreground',
                        )}
                      >
                        <Ikon aria-hidden="true" className="size-4" />
                      </div>
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate font-title text-sm font-semibold text-foreground">
                            {namaPerangkat(device)}
                          </span>
                          {device.current ? (
                            <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-label text-xs text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                              Perangkat Ini
                            </span>
                          ) : null}
                        </div>
                        <span className="font-sans text-sm tabular-nums text-muted-foreground">
                          {desktop ? 'BISA Desktop' : 'Browser Web'}
                          {device.ip_address ? ` • ${device.ip_address}` : ''}
                          {' • '}
                          {device.current
                            ? 'Aktif sekarang'
                            : `Terakhir aktif ${formatWaktu(device.last_seen_at)}`}
                        </span>
                      </div>
                    </div>

                    {device.current ? (
                      <span className="font-label text-xs text-muted-foreground">
                        Sesi Utama
                      </span>
                    ) : (
                      <button
                        className="rounded-sm border bg-card px-3 py-1.5 font-label text-xs text-foreground transition-colors hover:bg-red-50 hover:text-red-700 disabled:opacity-50 dark:hover:bg-red-950/40 dark:hover:text-red-300"
                        disabled={memproses !== null}
                        onClick={() => onRevoke(device.id)}
                        type="button"
                      >
                        {memproses === device.id
                          ? 'Mengeluarkan…'
                          : 'Keluarkan'}
                      </button>
                    )}
                  </div>
                );
              })
            : null}
        </div>
      </section>

      <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
        <section
          aria-label="Preferensi notifikasi"
          className="flex h-full flex-col gap-3 rounded-lg border bg-card p-5 shadow-sm lg:col-span-7"
        >
          <div className="flex items-center gap-2 border-b pb-2">
            <h3 className="font-title text-base font-semibold text-foreground">
              Preferensi Notifikasi
            </h3>
          </div>

          <div className="divide-y">
            <div className="flex items-center justify-between gap-4 py-3">
              <div className="flex flex-col gap-0.5">
                <span className="font-sans text-sm font-medium text-foreground">
                  Peringatan Login Desktop Baru
                </span>
                <span className="font-label text-xs text-muted-foreground">
                  Kirim email saat ada aplikasi desktop baru yang masuk
                </span>
              </div>
              <Switch
                aria-label="Aktifkan peringatan login perangkat baru"
                checked={notif.loginBaru}
                className="shrink-0 data-checked:bg-blue-600 dark:data-checked:bg-blue-600"
                onCheckedChange={(aktif) => ubahNotif({ loginBaru: aktif })}
              />
            </div>

            <div className="flex items-center justify-between gap-4 py-3">
              <div className="flex flex-col gap-0.5">
                <span className="font-sans text-sm font-medium text-foreground">
                  Ringkasan Tutup Toko Harian
                </span>
                <span className="font-label text-xs tabular-nums text-muted-foreground">
                  Rekap omzet &amp; pemakaian token tiap 21:00 WIB
                </span>
              </div>
              <Switch
                aria-label="Aktifkan ringkasan tutup toko harian"
                checked={notif.tutupToko}
                className="shrink-0 data-checked:bg-blue-600 dark:data-checked:bg-blue-600"
                onCheckedChange={(aktif) => ubahNotif({ tutupToko: aktif })}
              />
            </div>
          </div>

          <span className="font-label text-xs text-muted-foreground">
            Preferensi tersimpan di perangkat ini; pengiriman email belum aktif
            di server.
          </span>
        </section>

        <section
          aria-label="Zona berbahaya"
          className="flex h-full flex-col gap-4 rounded-lg border bg-card p-5 shadow-sm lg:col-span-5"
        >
          <div className="flex items-center gap-2 border-b pb-2">
            <TriangleAlertIcon
              aria-hidden="true"
              className="size-4 text-red-600 dark:text-red-400"
            />
            <h3 className="font-title text-base font-semibold text-red-700 dark:text-red-300">
              Zona Berbahaya
            </h3>
          </div>

          <p className="text-pretty font-sans text-sm text-muted-foreground">
            Menghapus akun akan mencabut seluruh akses agen, memutus
            sinkronisasi Desktop (.exe), dan menghapus riwayat sesi secara
            permanen.
          </p>

          <div className="mt-auto flex flex-col gap-3 pt-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <ButtonDanger
                className="gap-1.5"
                onClick={() => setKonfirmasiHapus(true)}
                type="button"
              >
                <Trash2Icon aria-hidden="true" className="size-4" />
                <span>Hapus Akun Permanen</span>
              </ButtonDanger>
            </div>
          </div>
        </section>
      </div>

      <AlertDialog onOpenChange={setKonfirmasiKeluar} open={konfirmasiKeluar}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Keluar dari Perangkat Ini?</AlertDialogTitle>
            <AlertDialogDescription>
              Anda akan keluar dari sesi yang sedang aktif di perangkat ini dan
              perlu masuk kembali untuk mengakses workspace.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <ButtonSecondary
              onClick={() => setKonfirmasiKeluar(false)}
              type="button"
            >
              Batal
            </ButtonSecondary>
            <ButtonDanger onClick={() => void keluar()} type="button">
              <LogOutIcon aria-hidden="true" className="size-4" />
              Keluar
            </ButtonDanger>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog onOpenChange={setKonfirmasiHapus} open={konfirmasiHapus}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Akun Permanen?</AlertDialogTitle>
            <AlertDialogDescription>
              Menghapus akun akan mencabut seluruh akses agen, memutus
              sinkronisasi Desktop (.exe), dan menghapus riwayat sesi secara
              permanen. Konfirmasi membutuhkan verifikasi PIN Owner &amp; 2FA.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <ButtonSecondary
              onClick={() => setKonfirmasiHapus(false)}
              type="button"
            >
              Batal
            </ButtonSecondary>
            <ButtonDanger
              onClick={() => setKonfirmasiHapus(false)}
              type="button"
            >
              <Trash2Icon aria-hidden="true" className="size-4" />
              Hapus Akun
            </ButtonDanger>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
