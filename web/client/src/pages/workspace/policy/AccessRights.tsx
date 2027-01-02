import { UserRoundIcon } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import HakAksesIllustration from '@/assets/illustration/hak-akses-illustration.png';
import { ButtonPrimary, ButtonSecondary } from '@/components/pixel-button';
import { AccessRightsRowSkeleton } from '@/components/skeleton';
import {
  getAccessSummary,
  getSession,
  type Invitation,
  type JoinRequest,
  reviewJoinRequest,
  type WorkspaceMember,
} from '@/lib/auth';

const PERAN_KELOLA_ANGGOTA = new Set(['owner', 'admin']);

type Anggota = {
  id: string;
  name: string;
  email: string;
  role: string;
  is_active: boolean;
};

function anggotaDariRingkasan(member: WorkspaceMember): Anggota {
  const email =
    'email' in member && typeof member.email === 'string' ? member.email : '';

  return {
    id: member.id,
    name: member.name,
    email,
    role: member.role,
    is_active: member.is_active,
  };
}

const opsiIzin = [
  { value: 'transaksi', label: 'Mencatat transaksi' },
  { value: 'stok', label: 'Mengelola stok barang' },
  { value: 'tagihan', label: 'Mengelola tagihan' },
];

const labelIzin: Record<string, string> = Object.fromEntries(
  opsiIzin.map((item) => [item.value, item.label]),
);

function formatBerlaku(value: string): string {
  return new Date(value).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function AccessRights() {
  const session = getSession();
  const hasSession = session !== null;
  const peran = session?.role?.name ?? session?.user?.role ?? '';
  const bolehKelola = PERAN_KELOLA_ANGGOTA.has(peran);
  const [anggota, setAnggota] = useState<Anggota[]>([]);
  const [undangan, setUndangan] = useState<Invitation[]>([]);
  const [permintaan, setPermintaan] = useState<JoinRequest[]>([]);
  const [rekanTim, setRekanTim] = useState<WorkspaceMember[]>([]);
  const [sedangMeninjau, setSedangMeninjau] = useState<string | null>(null);
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState<string | null>(null);
  // Mencegah state ter-update dari request lama saat halaman ditinggalkan.
  const cancelled = useRef(false);

  // Muat ulang data via satu endpoint ringkas /access-summary.
  const muatData = useCallback(
    async (tampilkanMemuat = false) => {
      if (tampilkanMemuat) setMemuat(true);
      if (!hasSession) {
        setAnggota([]);
        setUndangan([]);
        setPermintaan([]);
        setRekanTim([]);
        setGalat(null);
        setMemuat(false);
        return;
      }
      try {
        const ringkasan = await getAccessSummary();
        if (cancelled.current) return;
        if (ringkasan.can_manage) {
          setAnggota(ringkasan.members.map(anggotaDariRingkasan));
          setUndangan(ringkasan.invitations);
          setPermintaan(ringkasan.join_requests);
          setRekanTim([]);
        } else {
          // Staf: ringkasan anggota hanya-baca, tanpa wewenang kelola.
          setAnggota([]);
          setUndangan([]);
          setPermintaan([]);
          setRekanTim(ringkasan.members);
        }
        setGalat(null);
      } catch {
        setGalat('Gagal memuat data staf.');
      } finally {
        if (tampilkanMemuat) setMemuat(false);
      }
    },
    [hasSession],
  );

  // Muat pertama saat halaman dibuka.
  useEffect(() => {
    cancelled.current = false;
    void muatData(true);
    return () => {
      cancelled.current = true;
    };
  }, [muatData]);

  // Penyegaran berkala hanya saat tab aktif, supaya tidak menembak server di
  // background dan tidak menghabiskan kuota rate limit.
  useEffect(() => {
    if (!hasSession) return;

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') void muatData();
    }, 30000);

    const segarkanSaatAktif = () => {
      if (document.visibilityState === 'visible') void muatData();
    };

    window.addEventListener('focus', segarkanSaatAktif);
    document.addEventListener('visibilitychange', segarkanSaatAktif);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', segarkanSaatAktif);
      document.removeEventListener('visibilitychange', segarkanSaatAktif);
    };
  }, [muatData, hasSession]);

  const tinjauPermintaan = async (
    id: string,
    keputusan: 'approve' | 'reject',
  ) => {
    setSedangMeninjau(id);
    setGalat(null);
    try {
      await reviewJoinRequest(id, keputusan);
      await muatData();
    } catch {
      setGalat('Gagal menyimpan keputusan permintaan staf.');
    } finally {
      setSedangMeninjau(null);
    }
  };

  const ownerDariServer = anggota.find((item) => item.role === 'owner');
  const ownerRingkas = rekanTim.find((item) => item.role === 'owner');
  let owner: Anggota | null = ownerDariServer ?? null;
  if (!owner && ownerRingkas) {
    owner = {
      id: ownerRingkas.id,
      name: ownerRingkas.name,
      email: session?.store?.name ?? 'Pemilik workspace ini',
      is_active: ownerRingkas.is_active,
      role: ownerRingkas.role,
    };
  } else if (!owner && session) {
    owner = {
      id: session.user.id,
      name: bolehKelola ? session.user.name : 'Pemilik Usaha',
      email: bolehKelola
        ? session.user.email
        : (session.store?.name ?? 'Pemilik workspace ini'),
      is_active: session.user.is_active,
      role: 'owner',
    };
  }
  const staf = anggota.filter((item) => item.role === 'staff');
  const stafRingkas = rekanTim.filter((item) => item.role !== 'owner');
  const stafLainRingkas = stafRingkas.filter((item) => !item.is_self);
  const emailTerdaftar = new Set(
    anggota
      .filter((item) => item.role !== 'pending')
      .map((item) => item.email.toLowerCase()),
  );
  const undanganMenunggu = undangan.filter(
    (item) =>
      !emailTerdaftar.has(item.email.toLowerCase()) &&
      new Date(item.expires_at).getTime() > Date.now(),
  );

  return (
    <section className="flex flex-col rounded-lg border bg-card px-5 pt-5 pb-2 shadow-sm lg:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
        <div className="flex items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-md border bg-muted/40 p-1">
            <img
              alt="Ikon perisai hak akses BISA"
              className="size-full object-contain [image-rendering:pixelated]"
              height={44}
              src={HakAksesIllustration}
              width={44}
            />
          </div>
          <div className="flex flex-col">
            <h2 className="font-title text-base font-semibold tracking-tight text-foreground">
              Hak Akses &amp; Peran
            </h2>
            <span className="font-sans text-xs text-muted-foreground">
              {bolehKelola
                ? 'Undangan dibuat dari aplikasi desktop; permintaan bergabung diperiksa di sini dan disegarkan otomatis.'
                : 'Kamu terhubung ke workspace pemilik usaha ini sebagai staf. Hanya pemilik yang dapat mengelola anggota.'}
            </span>
          </div>
        </div>
      </div>

      {session && peran !== 'owner' ? (
        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-md border bg-muted/40 px-3 py-2.5">
          <div className="flex min-w-0 flex-col">
            <span className="font-label text-[10px] text-muted-foreground">
              Usaha
            </span>
            <span className="truncate font-sans text-sm font-medium text-foreground">
              {session.store?.name ?? '—'}
            </span>
          </div>
          <div className="flex min-w-0 flex-col">
            <span className="font-label text-[10px] text-muted-foreground">
              Ditugaskan oleh
            </span>
            <span className="truncate font-sans text-sm text-foreground">
              {bolehKelola
                ? 'Kamu sendiri (pemilik usaha)'
                : (owner?.name ?? 'Pemilik usaha')}
            </span>
          </div>
          <div className="flex min-w-0 flex-col">
            <span className="font-label text-[10px] text-muted-foreground">
              Peran kamu
            </span>
            <span className="font-sans text-sm text-foreground">
              {peran === 'staff'
                ? 'Staf'
                : peran === 'owner'
                  ? 'Pemilik Usaha'
                  : peran || 'Tamu'}
            </span>
          </div>
        </div>
      ) : null}

      {!bolehKelola && session ? (
        <p className="mt-3 rounded-sm border border-amber-300 bg-amber-50 px-3 py-2 font-sans text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-300">
          Kamu adalah staf di workspace ini. Permintaan bergabung dan
          pengelolaan anggota hanya dapat dilakukan pemilik usaha.
        </p>
      ) : null}

      {galat ? (
        <p
          className="mt-3 rounded-sm border border-red-300 bg-red-50 px-3 py-2 font-sans text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
          role="alert"
        >
          {galat}
        </p>
      ) : null}

      <div className="overflow-x-auto">
        <table className="w-full min-w-160 border-collapse text-left">
          <thead>
            <tr className="border-b">
              <th className="py-3 pr-4" scope="col">
                <span className="font-label text-xs text-muted-foreground">
                  Nama
                </span>
              </th>
              <th className="px-3 py-3" scope="col">
                <span className="font-label text-xs text-muted-foreground">
                  Email
                </span>
              </th>
              <th className="px-3 py-3" scope="col">
                <span className="font-label text-xs text-muted-foreground">
                  Kedudukan
                </span>
              </th>
              <th className="px-3 py-3" scope="col">
                <span className="font-label text-xs text-muted-foreground">
                  Status
                </span>
              </th>
              <th className="py-3 pl-3" scope="col">
                <span className="font-label text-xs text-muted-foreground">
                  Akses
                </span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {memuat ? (
              <>
                <AccessRightsRowSkeleton />
                <AccessRightsRowSkeleton />
              </>
            ) : null}
            {!memuat && owner ? (
              <tr>
                <td className="py-3.5 pr-4">
                  <span className="font-sans text-sm font-medium text-foreground">
                    {owner.name}
                  </span>
                </td>
                <td className="px-3 py-3.5">
                  <span className="font-label text-xs text-muted-foreground">
                    {bolehKelola ? owner.email : '—'}
                  </span>
                </td>
                <td className="px-3 py-3.5">
                  <span className="inline-flex items-center rounded-sm border border-blue-200 bg-blue-50 px-2 py-0.5 font-label text-xs text-blue-700 dark:border-blue-900 dark:bg-blue-950 dark:text-blue-300">
                    Pemilik Usaha
                  </span>
                </td>
                <td className="px-3 py-3.5">
                  <span className="font-label text-xs text-emerald-700 dark:text-emerald-300">
                    {owner.is_active ? 'Aktif' : 'Nonaktif'}
                  </span>
                </td>
                <td className="py-3.5 pl-3">
                  <span className="font-sans text-sm text-muted-foreground">
                    Akses penuh ke semua pengaturan
                  </span>
                </td>
              </tr>
            ) : null}
            {!memuat
              ? staf.map((item) => (
                  <tr key={item.id}>
                    <td className="py-3.5 pr-4">
                      <span className="font-sans text-sm font-medium text-foreground">
                        {item.name}
                      </span>
                    </td>
                    <td className="px-3 py-3.5">
                      <span className="font-label text-xs text-muted-foreground">
                        {bolehKelola ? item.email : '—'}
                      </span>
                    </td>
                    <td className="px-3 py-3.5">
                      <span className="inline-flex items-center rounded-sm border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-label text-xs text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300">
                        Staf
                      </span>
                    </td>
                    <td className="px-3 py-3.5">
                      <span
                        className={
                          item.is_active
                            ? 'font-label text-xs text-emerald-700 dark:text-emerald-300'
                            : 'font-label text-xs text-muted-foreground'
                        }
                      >
                        {item.is_active ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="py-3.5 pl-3">
                      <span className="font-sans text-sm text-muted-foreground">
                        Operasional harian &amp; tugas agen, tanpa kelola
                        pengguna/aturan
                      </span>
                    </td>
                  </tr>
                ))
              : null}
            {!memuat && bolehKelola && staf.length === 0 ? (
              <tr>
                <td
                  className="py-4 font-sans text-sm text-muted-foreground"
                  colSpan={5}
                >
                  Belum ada staf yang terdaftar.
                </td>
              </tr>
            ) : null}
            {!memuat && !bolehKelola
              ? stafRingkas.map((item) => (
                  <tr key={item.id}>
                    <td className="py-3.5 pr-4">
                      <span className="inline-flex items-center gap-1.5 font-sans text-sm font-medium text-foreground">
                        <UserRoundIcon className="size-3.5 text-muted-foreground" />
                        {item.name}
                        {item.is_self ? (
                          <span className="font-label text-[10px] text-muted-foreground">
                            (kamu)
                          </span>
                        ) : null}
                      </span>
                    </td>
                    <td className="px-3 py-3.5">
                      <span className="font-label text-xs text-muted-foreground">
                        —
                      </span>
                    </td>
                    <td className="px-3 py-3.5">
                      <span
                        className={
                          item.role === 'pending'
                            ? 'inline-flex items-center rounded-sm border border-amber-200 bg-amber-50 px-2 py-0.5 font-label text-xs text-amber-700 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300'
                            : 'inline-flex items-center rounded-sm border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-label text-xs text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300'
                        }
                      >
                        {item.role === 'pending'
                          ? 'Menunggu Persetujuan'
                          : 'Staf'}
                      </span>
                    </td>
                    <td className="px-3 py-3.5">
                      <span
                        className={
                          item.is_active
                            ? 'font-label text-xs text-emerald-700 dark:text-emerald-300'
                            : 'font-label text-xs text-muted-foreground'
                        }
                      >
                        {item.is_active ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="py-3.5 pl-3">
                      <span className="font-sans text-sm text-muted-foreground">
                        Operasional harian &amp; tugas agen
                      </span>
                    </td>
                  </tr>
                ))
              : null}
            {!memuat && !bolehKelola && stafLainRingkas.length === 0 ? (
              <tr>
                <td
                  className="py-4 font-sans text-sm text-muted-foreground"
                  colSpan={5}
                >
                  Kamu satu-satunya staf di workspace ini.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {permintaan.length > 0 ? (
        <div className="border-t py-3">
          <p className="font-label text-xs text-muted-foreground">
            Permintaan bergabung menunggu persetujuan
          </p>
          <ul className="mt-2 flex flex-col gap-3">
            {permintaan.map((item) => (
              <li
                className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-3"
                key={item.id}
              >
                <div className="flex flex-col gap-0.5">
                  <span className="font-sans text-sm font-medium text-foreground">
                    {item.name}
                  </span>
                  <span className="font-label text-xs text-muted-foreground">
                    {item.email} • meminta bergabung{' '}
                    {formatBerlaku(item.requested_at)}
                  </span>
                </div>
                <div className="flex gap-2">
                  <ButtonPrimary
                    disabled={sedangMeninjau !== null}
                    onClick={() => void tinjauPermintaan(item.id, 'approve')}
                  >
                    {sedangMeninjau === item.id ? 'Memproses…' : 'Setujui'}
                  </ButtonPrimary>
                  <ButtonSecondary
                    disabled={sedangMeninjau !== null}
                    onClick={() => void tinjauPermintaan(item.id, 'reject')}
                  >
                    Tolak
                  </ButtonSecondary>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {undanganMenunggu.length > 0 ? (
        <div className="border-t py-3">
          <p className="font-label text-xs text-muted-foreground">
            Undangan menunggu diterima
          </p>
          <ul className="mt-2 flex flex-col gap-1.5">
            {undanganMenunggu.map((item) => (
              <li
                className="flex flex-wrap items-center gap-x-2 gap-y-1 font-sans text-sm text-foreground"
                key={item.id}
              >
                <span>{item.email}</span>
                <span className="font-label text-xs text-muted-foreground">
                  •{' '}
                  {item.permissions.length > 0
                    ? item.permissions
                        .map((kunci) => labelIzin[kunci] ?? kunci)
                        .join(', ')
                    : 'Akses dasar staf'}{' '}
                  • berlaku sampai {formatBerlaku(item.expires_at)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
