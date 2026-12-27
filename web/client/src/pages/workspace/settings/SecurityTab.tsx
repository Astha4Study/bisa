import {
  EyeIcon,
  EyeOffIcon,
  KeyRoundIcon,
  LockIcon,
  MonitorSmartphoneIcon,
  QrCodeIcon,
  ShieldCheckIcon,
} from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { ButtonPrimary, ButtonSecondary } from '@/components/pixel-button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { ApiError, apiRequest, type Session } from '@/lib/auth';

const DUA_FAKTOR_KEY = 'bisa.settings.2fa';
const KUNCI_TOTP = 'BISA-7K9M-4P2X-8812';
const kodeCadangan = ['8492-1104', '3910-7742', '6621-5089', '1205-9384'];
const totalKodeCadangan = 6;

function bacaDuaFaktor(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(DUA_FAKTOR_KEY) === 'aktif';
  } catch {
    return false;
  }
}

function tulisDuaFaktor(aktif: boolean) {
  try {
    if (aktif) {
      localStorage.setItem(DUA_FAKTOR_KEY, 'aktif');
    } else {
      localStorage.removeItem(DUA_FAKTOR_KEY);
    }
  } catch {
    // Status tetap berlaku sampai halaman ditutup bila storage diblokir.
  }
}

function pesanGalat(error: unknown): string {
  if (error instanceof ApiError) {
    const detail = error.details?.[0];
    return detail?.message ? detail.message : error.message;
  }
  return 'Tidak dapat menghubungi server. Coba lagi.';
}

export default function SecurityTab({ session }: { session: Session | null }) {
  const [duaFaktorAktif, setDuaFaktorAktif] = useState(bacaDuaFaktor);
  const [totpPanelTerbuka, setTotpPanelTerbuka] = useState(false);
  const [totpTerverifikasi, setTotpTerverifikasi] = useState(false);
  const [kodeTotp, setKodeTotp] = useState('');
  const [galatTotp, setGalatTotp] = useState<string | null>(null);
  const [cadanganTerbuka, setCadanganTerbuka] = useState(false);
  const [modeLogin, setModeLogin] = useState<'google' | 'sandi'>('google');
  const [sandiSekarang, setSandiSekarang] = useState('');
  const [sandiBaru, setSandiBaru] = useState('');
  const [tampilSandiSekarang, setTampilSandiSekarang] = useState(false);
  const [tampilSandiBaru, setTampilSandiBaru] = useState(false);
  const [menyimpanSandi, setMenyimpanSandi] = useState(false);
  const [sandiTersimpan, setSandiTersimpan] = useState(false);
  const [galatSandi, setGalatSandi] = useState<string | null>(null);

  if (!session) return null;

  const sesi = session;
  const email = sesi.user.email;

  function ubahDuaFaktor(aktif: boolean) {
    setDuaFaktorAktif(aktif);
    tulisDuaFaktor(aktif);
    if (aktif && !totpTerverifikasi) setTotpPanelTerbuka(true);
  }

  function verifikasiTotp() {
    if (!/^\d{6}$/.test(kodeTotp)) {
      setGalatTotp('Kode harus 6 digit angka.');
      return;
    }
    setGalatTotp(null);
    setTotpTerverifikasi(true);
    setTotpPanelTerbuka(false);
  }

  async function simpanSandi(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setGalatSandi(null);
    setSandiTersimpan(false);

    if (!sandiSekarang) {
      setGalatSandi('Kata sandi saat ini wajib diisi.');
      return;
    }
    if (sandiBaru.length < 8) {
      setGalatSandi('Kata sandi baru minimal 8 karakter.');
      return;
    }
    if (sandiBaru.length > 72) {
      setGalatSandi('Kata sandi baru maksimal 72 karakter.');
      return;
    }

    setMenyimpanSandi(true);
    try {
      await apiRequest<Session['user']>(
        `/api/v1/users/${encodeURIComponent(sesi.user.id)}`,
        {
          method: 'PUT',
          body: JSON.stringify({
            name: sesi.user.name,
            email: sesi.user.email,
            password: sandiBaru,
          }),
        },
      );
      setSandiTersimpan(true);
      setSandiSekarang('');
      setSandiBaru('');
    } catch (error) {
      setGalatSandi(pesanGalat(error));
    } finally {
      setMenyimpanSandi(false);
    }
  }

  return (
    <section className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
      <div className="flex flex-col gap-5 rounded-lg border bg-card p-5 shadow-sm lg:col-span-7 lg:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
          <div className="flex items-center gap-2.5">
            <MonitorSmartphoneIcon
              aria-hidden="true"
              className="size-5 shrink-0 text-muted-foreground"
            />
            <div className="flex flex-col">
              <h3 className="font-title text-base font-semibold text-foreground">
                Autentikasi Dua Faktor (2FA)
              </h3>
              <span className="font-sans text-sm text-muted-foreground">
                Lapisan verifikasi kedua saat masuk dari perangkat baru
              </span>
            </div>
          </div>
          <Switch
            aria-label="Aktifkan autentikasi dua faktor"
            checked={duaFaktorAktif}
            className="data-checked:bg-blue-600 dark:data-checked:bg-blue-600"
            onCheckedChange={ubahDuaFaktor}
          />
        </div>

        <div className="divide-y">
          <div className="flex flex-col gap-3 pb-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-sm bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                  <QrCodeIcon aria-hidden="true" className="size-4" />
                </div>
                <div className="flex flex-col gap-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-title text-sm font-semibold text-foreground">
                      Aplikasi Autentikator (TOTP)
                    </span>
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-label text-xs text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                      Utama
                    </span>
                    {totpTerverifikasi ? (
                      <span className="rounded-full bg-blue-50 px-2 py-0.5 font-label text-xs text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                        Terverifikasi
                      </span>
                    ) : null}
                  </div>
                  <span className="font-sans text-sm text-muted-foreground">
                    Google Authenticator, Authy, atau 1Password
                  </span>
                </div>
              </div>
              <ButtonSecondary
                className="gap-1.5 px-3 py-1.5 text-xs"
                onClick={() => {
                  setTotpPanelTerbuka((sebelumnya) => !sebelumnya);
                  setGalatTotp(null);
                }}
                type="button"
              >
                Atur Ulang QR
              </ButtonSecondary>
            </div>

            {totpPanelTerbuka ? (
              <div className="flex flex-col items-start justify-between gap-4 rounded-md border bg-muted/40 p-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3.5">
                  <div
                    aria-label="Kode QR TOTP"
                    className="flex size-20 shrink-0 items-center justify-center rounded-sm border bg-card"
                    role="img"
                  >
                    <QrCodeIcon
                      aria-hidden="true"
                      className="size-10 text-foreground"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="font-label text-xs text-foreground">
                      Kunci Setup Manual:
                    </span>
                    <code className="rounded-sm border bg-card px-2 py-1 font-label text-xs tabular-nums text-foreground">
                      {KUNCI_TOTP}
                    </code>
                    <span className="font-sans text-sm text-muted-foreground">
                      Pindai QR lalu masukkan kode 6 digit.
                    </span>
                  </div>
                </div>
                <div className="flex w-full flex-col gap-1.5 sm:w-auto">
                  <div className="flex w-full items-center gap-2 sm:w-auto">
                    <label className="sr-only" htmlFor="settings-totp-code">
                      Kode 6 digit TOTP
                    </label>
                    <Input
                      className="h-9 w-28 rounded-sm bg-card text-center tabular-nums"
                      id="settings-totp-code"
                      inputMode="numeric"
                      maxLength={6}
                      onChange={(event) => {
                        setKodeTotp(
                          event.target.value.replace(/\D/g, '').slice(0, 6),
                        );
                        setGalatTotp(null);
                      }}
                      placeholder="123456"
                      value={kodeTotp}
                    />
                    <ButtonPrimary
                      className="gap-1.5 px-3.5 py-1.5 text-xs"
                      onClick={verifikasiTotp}
                      type="button"
                    >
                      Verifikasi
                    </ButtonPrimary>
                  </div>
                  {galatTotp ? (
                    <span
                      className="font-sans text-xs text-red-600 dark:text-red-400"
                      role="alert"
                    >
                      {galatTotp}
                    </span>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>

          <div className="flex flex-col gap-3 pt-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-sm bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-200">
                  <KeyRoundIcon aria-hidden="true" className="size-4" />
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="font-title text-sm font-semibold text-foreground">
                    Kode Pemulihan (Backup Codes)
                  </span>
                  <span className="font-sans text-sm tabular-nums text-muted-foreground">
                    {kodeCadangan.length} dari {totalKodeCadangan} kode sekali
                    pakai masih tersedia
                  </span>
                </div>
              </div>
              <ButtonSecondary
                className="gap-1.5 px-3 py-1.5 text-xs"
                onClick={() => setCadanganTerbuka((sebelumnya) => !sebelumnya)}
                type="button"
              >
                {cadanganTerbuka ? 'Sembunyikan Kode' : 'Lihat Kode'}
              </ButtonSecondary>
            </div>

            {cadanganTerbuka ? (
              <div className="flex flex-col gap-2.5 rounded-md border bg-muted/40 p-3.5">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {kodeCadangan.map((kode) => (
                    <span
                      className="rounded-sm border bg-card px-2.5 py-1.5 text-center font-label text-xs tabular-nums text-foreground"
                      key={kode}
                    >
                      {kode}
                    </span>
                  ))}
                </div>
                <span className="font-label text-xs text-muted-foreground">
                  Simpan di tempat aman. Setiap kode hanya berlaku 1 kali masuk.
                </span>
              </div>
            ) : null}
          </div>
        </div>

        <p className="border-t pt-3 font-label text-xs text-muted-foreground">
          Verifikasi 2FA di server belum tersedia; status 2FA dan kode cadangan
          ini tersimpan di perangkat ini.
        </p>
      </div>

      <div className="flex flex-col gap-5 lg:col-span-5">
        <div className="flex flex-col gap-4 rounded-lg border bg-card p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
            <div className="flex items-center gap-2">
              <LockIcon
                aria-hidden="true"
                className="size-4 text-muted-foreground"
              />
              <h3 className="font-title text-base font-semibold text-foreground">
                Kata Sandi &amp; Login
              </h3>
            </div>
            <button
              className="rounded-sm border bg-muted/40 px-2.5 py-1 font-label text-xs text-muted-foreground transition-colors hover:text-foreground"
              onClick={() =>
                setModeLogin((sebelumnya) =>
                  sebelumnya === 'google' ? 'sandi' : 'google',
                )
              }
              type="button"
            >
              {modeLogin === 'google'
                ? 'Mode: Google SSO'
                : 'Mode: Email & Kata Sandi'}
            </button>
          </div>

          {modeLogin === 'google' ? (
            <div className="flex flex-col gap-3">
              <div className="flex items-start gap-3 rounded-md border bg-muted/40 p-3.5">
                <ShieldCheckIcon
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                />
                <div className="flex flex-col gap-1">
                  <span className="font-title text-sm font-semibold text-foreground">
                    Masuk dengan Google
                  </span>
                  <span className="text-pretty font-sans text-sm text-muted-foreground">
                    Akun ini ({email}) dapat masuk lewat Google SSO. Kata sandi
                    dikelola langsung oleh Google.
                  </span>
                </div>
              </div>
              <ButtonSecondary
                className="w-full gap-1.5"
                onClick={() => setModeLogin('sandi')}
                type="button"
              >
                Atur Kata Sandi Lokal Cadangan
              </ButtonSecondary>
            </div>
          ) : (
            <form className="flex flex-col gap-3.5" onSubmit={simpanSandi}>
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-xs text-muted-foreground">
                  Ubah kata sandi akun lokal
                </span>
                {sandiTersimpan ? (
                  <span
                    className="rounded-full bg-emerald-50 px-2 py-0.5 font-label text-xs text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                    role="status"
                  >
                    Diperbarui
                  </span>
                ) : null}
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  className="font-label text-xs text-foreground"
                  htmlFor="settings-pw-current"
                >
                  Kata Sandi Saat Ini
                </label>
                <div className="relative">
                  <Input
                    className="h-10 w-full rounded-sm bg-card pr-10"
                    id="settings-pw-current"
                    onChange={(event) => {
                      setSandiSekarang(event.target.value);
                      setSandiTersimpan(false);
                    }}
                    placeholder="••••••••"
                    required
                    type={tampilSandiSekarang ? 'text' : 'password'}
                    value={sandiSekarang}
                  />
                  <button
                    aria-label="Tampilkan kata sandi saat ini"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    onClick={() =>
                      setTampilSandiSekarang((sebelumnya) => !sebelumnya)
                    }
                    type="button"
                  >
                    {tampilSandiSekarang ? (
                      <EyeOffIcon aria-hidden="true" className="size-4" />
                    ) : (
                      <EyeIcon aria-hidden="true" className="size-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  className="font-label text-xs text-foreground"
                  htmlFor="settings-pw-new"
                >
                  Kata Sandi Baru
                </label>
                <div className="relative">
                  <Input
                    className="h-10 w-full rounded-sm bg-card pr-10"
                    id="settings-pw-new"
                    maxLength={72}
                    onChange={(event) => {
                      setSandiBaru(event.target.value);
                      setSandiTersimpan(false);
                    }}
                    placeholder="Minimal 8 karakter"
                    required
                    type={tampilSandiBaru ? 'text' : 'password'}
                    value={sandiBaru}
                  />
                  <button
                    aria-label="Tampilkan kata sandi baru"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    onClick={() =>
                      setTampilSandiBaru((sebelumnya) => !sebelumnya)
                    }
                    type="button"
                  >
                    {tampilSandiBaru ? (
                      <EyeOffIcon aria-hidden="true" className="size-4" />
                    ) : (
                      <EyeIcon aria-hidden="true" className="size-4" />
                    )}
                  </button>
                </div>
              </div>

              {galatSandi ? (
                <p
                  className="rounded-sm border border-red-300 bg-red-50 px-3 py-2 font-sans text-xs text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
                  role="alert"
                >
                  {galatSandi}
                </p>
              ) : null}

              <ButtonPrimary
                className="w-full gap-1.5"
                disabled={menyimpanSandi}
                type="submit"
              >
                {menyimpanSandi ? 'Menyimpan…' : 'Simpan Kata Sandi Baru'}
              </ButtonPrimary>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
