import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { type FormEvent, useEffect, useMemo, useState } from 'react';
import OnboardingIllustration from '@/assets/illustration/onboarding-illustration.png';
import { Logo } from '@/components/icon';
import { Link } from '@/components/link';
import { ButtonPrimary } from '@/components/pixel-button';
import { Input } from '@/components/ui/input';
import { SelectBasic } from '@/components/ui/select-basic';
import {
  ApiError,
  clearSession,
  getSession,
  getToken,
  me,
  saveSession,
  updateStoreProfile,
} from '@/lib/auth';

export const Route = createFileRoute('/_auth/onboarding/')({
  component: RouteComponent,
});

const jenisUsahaDasar = [
  { label: 'Ritel / Toko', value: 'ritel' },
  { label: 'Jasa / Layanan', value: 'jasa' },
];

const labelValidasi: Record<string, string> = {
  name: 'Nama usaha',
  type: 'Jenis usaha',
  address: 'Alamat',
};

function pesanGalatApi(error: ApiError): string {
  const detail = error.details?.[0];
  if (!detail) return error.message;
  const label = detail.field ? labelValidasi[detail.field] : undefined;
  if (detail.message === 'is required') {
    return label ? `${label} wajib diisi.` : 'Ada data wajib yang belum diisi.';
  }
  const batas = detail.message.match(
    /^must be (at least|at most) (\d+) characters$/,
  );
  if (batas) {
    return `${label ?? 'Data'} ${batas[1] === 'at least' ? 'minimal' : 'maksimal'} ${batas[2]} karakter.`;
  }
  return label ? `${label}: ${detail.message}` : detail.message;
}

function RouteComponent() {
  const navigate = useNavigate();
  const [siap, setSiap] = useState(false);
  const [namaUsaha, setNamaUsaha] = useState('');
  const [jenis, setJenis] = useState('ritel');
  const [jenisLain, setJenisLain] = useState('');
  const [menuJenisTerbuka, setMenuJenisTerbuka] = useState(false);
  const [alamat, setAlamat] = useState('');
  const [galat, setGalat] = useState<string | null>(null);
  const [memproses, setMemproses] = useState(false);

  const opsiJenis = useMemo(() => {
    if (jenis && !jenisUsahaDasar.some((item) => item.value === jenis)) {
      return [...jenisUsahaDasar, { label: jenis, value: jenis }];
    }
    return jenisUsahaDasar;
  }, [jenis]);

  useEffect(() => {
    if (!getToken()) {
      void navigate({ to: '/login' });
      return;
    }

    let batal = false;
    me()
      .then((fresh) => {
        if (batal) return;
        const cached = getSession();
        if (cached) {
          saveSession({
            ...cached,
            user: fresh.user,
            store: fresh.store,
            role: fresh.role,
          });
        }
        if (fresh.role?.name === 'staff') {
          void navigate({ to: '/workspace/tasks' });
          return;
        }
        if (fresh.store?.name && fresh.store?.type) {
          void navigate({ to: '/workspace' });
          return;
        }
        setNamaUsaha(fresh.store?.name ?? '');
        const tipe = fresh.store?.type || 'ritel';
        setJenis(tipe);
        setJenisLain(tipe === 'ritel' || tipe === 'jasa' ? '' : tipe);
        setAlamat(fresh.store?.address ?? '');
        setSiap(true);
      })
      .catch(() => {
        if (batal) return;
        clearSession();
        void navigate({ to: '/login' });
      });

    return () => {
      batal = true;
    };
  }, [navigate]);

  function pilihJenis(nilai: string) {
    setJenis(nilai);
    setJenisLain(nilai === 'ritel' || nilai === 'jasa' ? '' : nilai);
  }

  function pakaiJenisLain() {
    const bersih = jenisLain.trim();
    if (!bersih || bersih.length > 100) return;
    setJenis(bersih);
    setJenisLain(bersih);
    setMenuJenisTerbuka(false);
  }

  async function simpan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setGalat(null);

    const nama = namaUsaha.trim();
    const alamatBersih = alamat.trim();
    const jenisFinal = jenis.trim();

    if (!nama) {
      setGalat('Nama usaha wajib diisi.');
      return;
    }
    if (nama.length < 2) {
      setGalat('Nama usaha minimal 2 karakter.');
      return;
    }
    if (nama.length > 255) {
      setGalat('Nama usaha maksimal 255 karakter.');
      return;
    }
    if (!jenisFinal) {
      setGalat('Jenis usaha wajib dipilih atau ditulis.');
      return;
    }
    if (jenisFinal.length > 100) {
      setGalat('Jenis usaha maksimal 100 karakter.');
      return;
    }
    if (alamatBersih.length > 500) {
      setGalat('Alamat maksimal 500 karakter.');
      return;
    }

    setMemproses(true);
    try {
      await updateStoreProfile({
        name: nama,
        type: jenisFinal,
        address: alamatBersih,
      });
      const fresh = await me();
      const cached = getSession();
      if (cached) {
        saveSession({
          ...cached,
          user: fresh.user,
          store: fresh.store,
          role: fresh.role,
        });
      }
      await navigate({ to: '/workspace' });
    } catch (error) {
      setMemproses(false);
      if (error instanceof ApiError) {
        setGalat(pesanGalatApi(error));
        return;
      }
      setGalat('Tidak dapat menghubungi server.');
    }
  }

  if (!siap) {
    return (
      <main className="relative flex min-h-screen w-full items-center justify-center px-4 py-10">
        <span className="font-label text-xs text-muted-foreground">
          Memuat data usaha…
        </span>
      </main>
    );
  }

  return (
    <main className="relative flex min-h-screen w-full items-center justify-center overflow-hidden px-4 py-10">
      <Link className="absolute top-4 right-4 z-20 sm:top-6 sm:right-6" to="/">
        <Logo className="h-7" />
      </Link>
      <img
        alt="Ilustrasi pixel ruang layanan loket BISA"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-auto w-full select-none object-contain object-bottom [image-rendering:pixelated]"
        src={OnboardingIllustration}
      />
      <form
        className="relative z-10 flex w-full max-w-md flex-col gap-4 rounded-lg border bg-card p-6 shadow-sm"
        noValidate
        onSubmit={simpan}
      >
        <div className="flex flex-col gap-1">
          <h1 className="font-title text-xl font-semibold text-foreground">
            Lengkapi Data Usaha
          </h1>
          <p className="font-sans text-sm text-muted-foreground">
            Data ini dipakai untuk nama di laporan dan struk, serta menyesuaikan
            fitur dengan usaha Anda.
          </p>
        </div>

        {galat ? (
          <p
            className="rounded-sm border border-red-300 bg-red-50 px-3 py-2 font-sans text-sm text-red-700"
            role="alert"
          >
            {galat}
          </p>
        ) : null}

        {/* biome-ignore lint/a11y/noLabelWithoutControl: label membungkus komponen Input shadcn */}
        <label className="flex flex-col gap-1.5">
          <span className="font-label text-xs text-foreground">
            Nama Usaha{' '}
            <span aria-hidden="true" className="text-red-600">
              *
            </span>
          </span>
          <Input
            className="h-11"
            maxLength={255}
            onChange={(event) => setNamaUsaha(event.target.value)}
            placeholder="Contoh: Warung Bakso Berkah"
            required
            value={namaUsaha}
          />
        </label>

        <div className="flex flex-col gap-1.5">
          <span className="font-label text-xs text-foreground">
            Jenis Usaha{' '}
            <span aria-hidden="true" className="text-red-600">
              *
            </span>
          </span>
          <SelectBasic
            className="h-8 w-full rounded-sm bg-card"
            customInput={{
              value: jenisLain,
              placeholder: 'Tulis jenis usaha lain…',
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

        {/* biome-ignore lint/a11y/noLabelWithoutControl: label membungkus komponen Input shadcn */}
        <label className="flex flex-col gap-1.5">
          <span className="font-label text-xs text-foreground">
            Alamat (Opsional)
          </span>
          <Input
            className="h-11"
            maxLength={500}
            onChange={(event) => setAlamat(event.target.value)}
            placeholder="Alamat usaha (boleh dikosongkan)"
            value={alamat}
          />
        </label>

        <ButtonPrimary className="w-full" disabled={memproses} type="submit">
          {memproses ? 'Menyimpan…' : 'Simpan & Mulai'}
        </ButtonPrimary>
      </form>
    </main>
  );
}
