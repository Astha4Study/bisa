import { useEffect, useState } from 'react';
import HakAksesIllustration from '@/assets/illustration/hak-akses-illustration.png';
import { ButtonPrimary, ButtonSecondary } from '@/components/pixel-button';
import {
  apiRequest,
  getSession,
  type JoinRequest,
  listInvitations,
  listJoinRequests,
  reviewJoinRequest,
} from '@/lib/auth';

type Anggota = {
  id: string;
  name: string;
  email: string;
  role: string;
  is_active: boolean;
};

type Undangan = {
  id: string;
  email: string;
  permissions: string[];
  expires_at: string;
};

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
  const [anggota, setAnggota] = useState<Anggota[]>([]);
  const [undangan, setUndangan] = useState<Undangan[]>([]);
  const [permintaan, setPermintaan] = useState<JoinRequest[]>([]);
  const [sedangMeninjau, setSedangMeninjau] = useState<string | null>(null);
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState<string | null>(null);

  useEffect(() => {
    let batal = false;
    Promise.all([
      apiRequest<Anggota[]>('/api/v1/users'),
      listInvitations(),
      listJoinRequests(),
    ])
      .then(([daftarAnggota, daftarUndangan, daftarPermintaan]) => {
        if (batal) return;
        setAnggota(daftarAnggota);
        setUndangan(daftarUndangan);
        setPermintaan(daftarPermintaan);
      })
      .catch(() => {
        if (batal) return;
        setGalat('Gagal memuat data staf.');
      })
      .finally(() => {
        if (!batal) setMemuat(false);
      });
    return () => {
      batal = true;
    };
  }, []);

  const tinjauPermintaan = async (
    id: string,
    keputusan: 'approve' | 'reject',
  ) => {
    setSedangMeninjau(id);
    setGalat(null);
    try {
      await reviewJoinRequest(id, keputusan);
      setPermintaan(await listJoinRequests());
      setAnggota(await apiRequest<Anggota[]>('/api/v1/users'));
    } catch {
      setGalat('Gagal menyimpan keputusan permintaan staf.');
    } finally {
      setSedangMeninjau(null);
    }
  };

  const owner =
    anggota.find((item) => item.role === 'owner') ??
    (session
      ? {
          id: session.user.id,
          name: session.user.name,
          email: session.user.email,
          role: 'owner',
          is_active: session.user.is_active,
        }
      : null);
  const staf = anggota.filter((item) => item.role === 'staff');
  const emailTerdaftar = new Set(
    anggota.map((item) => item.email.toLowerCase()),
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
              Undangan dibuat dari aplikasi desktop; permintaan bergabung
              diperiksa di sini.
            </span>
          </div>
        </div>
      </div>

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
              <tr>
                <td
                  className="py-4 font-label text-xs text-muted-foreground"
                  colSpan={5}
                >
                  Memuat data staf…
                </td>
              </tr>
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
                    {owner.email}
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
                        {item.email}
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
            {!memuat && staf.length === 0 ? (
              <tr>
                <td
                  className="py-4 font-sans text-sm text-muted-foreground"
                  colSpan={5}
                >
                  Belum ada staf yang terdaftar.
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
