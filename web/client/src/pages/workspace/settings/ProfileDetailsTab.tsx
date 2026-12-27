import {
  GlobeIcon,
  ImageIcon,
  InfoIcon,
  LockIcon,
  SaveIcon,
} from 'lucide-react';
import { type FormEvent, useMemo, useState } from 'react';
import { ButtonPrimary, ButtonSecondary } from '@/components/pixel-button';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { SelectBasic } from '@/components/ui/select-basic';
import {
  ApiError,
  apiRequest,
  type Session,
  saveSession,
  updateStoreProfile,
} from '@/lib/auth';
import { opsiAvatarProfil, srcAvatarProfil } from '@/lib/avatar-profil';
import {
  jenisUsahaStandar,
  opsiJenisUsaha,
  PLACEHOLDER_JENIS_LAIN,
} from '@/lib/jenis-usaha';

const PREF_KEY = 'bisa.settings.preferences';

const opsiZonaWaktu = [
  { label: 'WIB (UTC+07:00) — Jakarta', value: 'WIB' },
  { label: 'WITA (UTC+08:00) — Makassar', value: 'WITA' },
  { label: 'WIT (UTC+09:00) — Jayapura', value: 'WIT' },
];

type Preferensi = {
  zonaWaktu: 'WIB' | 'WITA' | 'WIT';
};

function bacaPreferensi(): Preferensi {
  const bawaan: Preferensi = { zonaWaktu: 'WIB' };
  if (typeof window === 'undefined') return bawaan;
  try {
    const mentah = localStorage.getItem(PREF_KEY);
    if (!mentah) return bawaan;
    const data = JSON.parse(mentah) as Partial<Preferensi>;
    return {
      zonaWaktu:
        data.zonaWaktu === 'WITA' || data.zonaWaktu === 'WIT'
          ? data.zonaWaktu
          : 'WIB',
    };
  } catch {
    return bawaan;
  }
}

function tulisPreferensi(preferensi: Preferensi) {
  try {
    localStorage.setItem(PREF_KEY, JSON.stringify(preferensi));
  } catch {
    // Preferensi tetap berlaku sampai halaman ditutup bila storage diblokir.
  }
}

function pesanGalat(error: unknown): string {
  if (error instanceof ApiError) {
    const detail = error.details?.[0];
    return detail?.message ? detail.message : error.message;
  }
  return 'Tidak dapat menghubungi server. Coba lagi.';
}

export default function ProfileDetailsTab({
  session,
  onSessionChange,
}: {
  session: Session | null;
  onSessionChange: (session: Session) => void;
}) {
  const [namaLengkap, setNamaLengkap] = useState(session?.user.name ?? '');
  const [namaUsaha, setNamaUsaha] = useState(session?.store.name ?? '');
  const tipeAwal = session?.store.type || 'ritel';
  const [jenis, setJenis] = useState(tipeAwal);
  const [jenisLain, setJenisLain] = useState(
    jenisUsahaStandar(tipeAwal) ? '' : tipeAwal,
  );
  const [menuJenisTerbuka, setMenuJenisTerbuka] = useState(false);
  const [menyimpan, setMenyimpan] = useState(false);
  const [tersimpan, setTersimpan] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [preferensi, setPreferensi] = useState<Preferensi>(bacaPreferensi);
  const [dialogAvatarTerbuka, setDialogAvatarTerbuka] = useState(false);
  const [menyimpanAvatar, setMenyimpanAvatar] = useState(false);
  const [galatAvatar, setGalatAvatar] = useState<string | null>(null);
  const [avatarAktif, setAvatarAktif] = useState(session?.user.avatar ?? '');
  const opsiJenis = useMemo(() => opsiJenisUsaha(jenis), [jenis]);

  if (!session) return null;

  const sesi = session;
  const email = sesi.user.email;
  const storeSlug = sesi.store.slug || '-';
  const avatarTerpilih = avatarAktif || sesi.user.avatar || '';
  const avatarSaatIni = srcAvatarProfil(avatarTerpilih);

  async function simpanAvatar(avatar: string) {
    const sebelumnya = avatarTerpilih;
    setGalatAvatar(null);
    setAvatarAktif(avatar);
    setMenyimpanAvatar(true);
    try {
      const userBaru = await apiRequest<Session['user']>(
        `/api/v1/users/${encodeURIComponent(sesi.user.id)}`,
        {
          method: 'PUT',
          body: JSON.stringify({
            name: sesi.user.name,
            email: sesi.user.email,
            avatar,
          }),
        },
      );
      const next: Session = {
        ...sesi,
        user: { ...sesi.user, ...userBaru, avatar: userBaru.avatar || avatar },
      };
      saveSession(next);
      onSessionChange(next);
      setAvatarAktif(next.user.avatar ?? avatar);
      setDialogAvatarTerbuka(false);
    } catch (error) {
      setAvatarAktif(sebelumnya);
      setGalatAvatar(pesanGalat(error));
    } finally {
      setMenyimpanAvatar(false);
    }
  }

  function ubahPreferensi(next: Partial<Preferensi>) {
    setPreferensi((sebelumnya) => {
      const gabungan = { ...sebelumnya, ...next };
      tulisPreferensi(gabungan);
      return gabungan;
    });
  }

  function pilihJenis(nilai: string) {
    setJenis(nilai);
    setJenisLain(jenisUsahaStandar(nilai) ? '' : nilai);
    setTersimpan(false);
  }

  function pakaiJenisLain() {
    const bersih = jenisLain.trim();
    if (!bersih || bersih.length > 100) return;
    setJenis(bersih);
    setJenisLain(bersih);
    setMenuJenisTerbuka(false);
    setTersimpan(false);
  }

  async function simpanProfil(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setGalat(null);
    setTersimpan(false);

    const name = namaLengkap.trim();
    const storeName = namaUsaha.trim();
    const type = jenis.trim();

    if (name.length < 2) {
      setGalat('Nama lengkap minimal 2 karakter.');
      return;
    }
    if (name.length > 100) {
      setGalat('Nama lengkap maksimal 100 karakter.');
      return;
    }
    if (storeName.length < 2) {
      setGalat('Nama usaha minimal 2 karakter.');
      return;
    }
    if (storeName.length > 255) {
      setGalat('Nama usaha maksimal 255 karakter.');
      return;
    }
    if (!type) {
      setGalat('Jenis usaha wajib dipilih atau ditulis.');
      return;
    }
    if (type.length > 100) {
      setGalat('Jenis usaha maksimal 100 karakter.');
      return;
    }

    setMenyimpan(true);
    try {
      const [userBaru, tokoBaru] = await Promise.all([
        apiRequest<Session['user']>(
          `/api/v1/users/${encodeURIComponent(sesi.user.id)}`,
          {
            method: 'PUT',
            body: JSON.stringify({ name, email }),
          },
        ),
        updateStoreProfile({
          name: storeName,
          type,
          address: sesi.store.address ?? '',
        }),
      ]);

      const next: Session = {
        ...sesi,
        user: { ...sesi.user, ...userBaru },
        store: tokoBaru,
      };
      saveSession(next);
      onSessionChange(next);
      setNamaLengkap(next.user.name);
      setNamaUsaha(next.store.name);
      const tipeBaru = next.store.type || 'ritel';
      setJenis(tipeBaru);
      setJenisLain(jenisUsahaStandar(tipeBaru) ? '' : tipeBaru);
      setTersimpan(true);
    } catch (error) {
      setGalat(pesanGalat(error));
    } finally {
      setMenyimpan(false);
    }
  }

  return (
    <section className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
      <form
        className="flex flex-col gap-5 rounded-lg border bg-card p-5 shadow-sm lg:col-span-8 lg:p-6"
        noValidate
        onSubmit={simpanProfil}
      >
        <div className="flex items-center justify-between gap-3 border-b pb-3">
          <div className="flex flex-col gap-0.5">
            <h3 className="font-title text-base font-semibold text-foreground">
              Identitas Akun &amp; Usaha
            </h3>
            <span className="font-sans text-sm text-muted-foreground">
              Ubah nama tampilan, detail kontak, dan identitas workspace Anda
            </span>
          </div>
          {tersimpan ? (
            <span
              className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 font-label text-xs text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
              role="status"
            >
              Profil Disimpan
            </span>
          ) : null}
        </div>

        <div className="flex flex-col gap-3">
          <span className="font-label text-xs text-foreground">
            Foto Profil
          </span>
          <div className="flex flex-wrap items-center gap-3.5">
            <img
              alt="Avatar profil akun"
              className="size-12 shrink-0 rounded-md border bg-muted/40 object-cover"
              height={80}
              src={avatarSaatIni}
              width={80}
            />
            <ButtonSecondary
              className="gap-1.5 px-3 py-1.5 text-xs"
              onClick={() => {
                setGalatAvatar(null);
                setDialogAvatarTerbuka(true);
              }}
              type="button"
            >
              <ImageIcon aria-hidden="true" className="size-4" />
              Pilih Avatar Wajah
            </ButtonSecondary>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label
              className="font-label text-xs text-foreground"
              htmlFor="settings-full-name"
            >
              Nama Lengkap
            </label>
            <Input
              className="h-10 rounded-sm bg-card"
              id="settings-full-name"
              maxLength={100}
              onChange={(event) => {
                setNamaLengkap(event.target.value);
                setTersimpan(false);
              }}
              placeholder="Nama lengkap Anda"
              required
              value={namaLengkap}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="font-label text-xs text-foreground">
              Jenis Usaha
            </span>
            <SelectBasic
              className="h-10! w-full rounded-sm bg-card"
              customInput={{
                value: jenisLain,
                placeholder: PLACEHOLDER_JENIS_LAIN,
                onChange: setJenisLain,
                onCommit: pakaiJenisLain,
              }}
              items={opsiJenis}
              onOpenChange={setMenuJenisTerbuka}
              onValueChange={pilihJenis}
              open={menuJenisTerbuka}
              value={jenis}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              className="font-label text-xs text-foreground"
              htmlFor="settings-email"
            >
              Alamat Email (Terkunci)
            </label>
            <div className="relative">
              <Input
                aria-describedby="settings-email-note"
                className="h-10 cursor-not-allowed rounded-sm bg-muted/40 pr-9 text-muted-foreground"
                disabled
                id="settings-email"
                readOnly
                value={email}
              />
              <LockIcon
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
              />
            </div>
            <span
              className="font-label text-xs text-muted-foreground"
              id="settings-email-note"
            >
              Terikat dengan akun login dan tidak dapat diubah
            </span>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              className="font-label text-xs text-foreground"
              htmlFor="settings-business-name"
            >
              Nama Usaha / Workspace
            </label>
            <Input
              className="h-10 rounded-sm bg-card"
              id="settings-business-name"
              maxLength={255}
              onChange={(event) => {
                setNamaUsaha(event.target.value);
                setTersimpan(false);
              }}
              placeholder="Contoh: Warung Bakso Berkah"
              required
              value={namaUsaha}
            />
          </div>
        </div>

        {galat ? (
          <p
            className="rounded-sm border border-red-300 bg-red-50 px-3 py-2 font-sans text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
            role="alert"
          >
            {galat}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
          <span className="font-label text-xs tabular-nums text-muted-foreground">
            ID Workspace: #{storeSlug}
          </span>
          <ButtonPrimary className="gap-2" disabled={menyimpan} type="submit">
            <SaveIcon aria-hidden="true" className="size-4" />
            <span>{menyimpan ? 'Menyimpan…' : 'Simpan Nama & Profil'}</span>
          </ButtonPrimary>
        </div>
      </form>

      <div className="flex flex-col gap-5 lg:col-span-4">
        <section className="flex flex-col gap-4 rounded-lg border bg-card p-5 shadow-sm">
          <div className="flex items-center gap-2 border-b pb-3">
            <GlobeIcon
              aria-hidden="true"
              className="size-4 text-muted-foreground"
            />
            <h3 className="font-title text-base font-semibold text-foreground">
              Wilayah &amp; Zona Waktu
            </h3>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="font-label text-xs text-foreground">
              Zona Waktu Laporan
            </span>
            <SelectBasic
              className="w-full rounded-sm bg-card"
              items={opsiZonaWaktu}
              onValueChange={(nilai) =>
                ubahPreferensi({
                  zonaWaktu:
                    nilai === 'WITA' || nilai === 'WIT' ? nilai : 'WIB',
                })
              }
              value={preferensi.zonaWaktu}
            />
          </div>

          <div className="flex items-start gap-2.5 rounded-md border bg-muted/40 p-3">
            <InfoIcon
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-muted-foreground"
            />
            <span className="text-pretty font-sans text-sm text-muted-foreground">
              Zona waktu menentukan jadwal tutup buku kasir dan cap waktu pada
              Audit Log. Preferensi ini tersimpan di perangkat ini.
            </span>
          </div>
        </section>
      </div>

      <AlertDialog
        onOpenChange={setDialogAvatarTerbuka}
        open={dialogAvatarTerbuka}
      >
        <AlertDialogContent className="max-w-lg">
          <AlertDialogHeader>
            <AlertDialogTitle>Pilih Avatar Wajah</AlertDialogTitle>
            <AlertDialogDescription>
              Pilih salah satu ilustrasi wajah untuk ditampilkan sebagai foto
              profil akun Anda.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {galatAvatar ? (
            <p
              className="rounded-sm border border-red-300 bg-red-50 px-3 py-2 font-sans text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
              role="alert"
            >
              {galatAvatar}
            </p>
          ) : null}

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {opsiAvatarProfil.map((item) => {
              const terpilih = avatarTerpilih === item.value;
              return (
                <button
                  aria-pressed={terpilih}
                  className={`flex flex-col items-center gap-1.5 rounded-md border p-1.5 transition-colors disabled:pointer-events-none disabled:opacity-50 ${
                    terpilih
                      ? 'border-blue-600 ring-2 ring-blue-600/30'
                      : 'border-border hover:border-blue-600'
                  }`}
                  disabled={menyimpanAvatar}
                  key={item.value}
                  onClick={() => void simpanAvatar(item.value)}
                  type="button"
                >
                  <img
                    alt=""
                    className="aspect-square w-full rounded-sm object-cover"
                    height={96}
                    src={item.src}
                    width={96}
                  />
                  <span className="font-label text-[10px] text-foreground">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>

          <AlertDialogFooter>
            <ButtonSecondary
              onClick={() => setDialogAvatarTerbuka(false)}
              type="button"
            >
              Tutup
            </ButtonSecondary>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
