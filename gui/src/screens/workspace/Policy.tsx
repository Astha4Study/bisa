import {
  HashIcon,
  KeyRoundIcon,
  LockIcon,
  MegaphoneIcon,
  MonitorIcon,
  PercentIcon,
  ReceiptTextIcon,
  ShieldCheckIcon,
  WalletIcon,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { ButtonDanger, ButtonSecondary } from '@/components/pixel-button';
import { Badge, Card, CardHeader } from '@/components/ui/card';
import { SelectBasic } from '@/components/ui/select-basic';
import { Switch } from '@/components/ui/switch';
import {
  type ApiSession,
  type InvitationItem,
  listInvitationsRequest,
  listUsersRequest,
  type UserItem,
} from '@/lib/api';
import { permissionsFor, type PeranAktif } from '@/lib/rbac';

interface PolicyProps {
  role: PeranAktif;
  session?: ApiSession | null;
}

function barisUntukPeran(role: string): Pick<
  (typeof akses)[number],
  'bacaPos' | 'approve' | 'ubahPolicy' | 'terkunci'
> {
  if (role === 'owner' || role === 'admin') {
    return {
      bacaPos: 'Penuh',
      approve: 'Butuh PIN Owner',
      ubahPolicy: 'Diizinkan',
      terkunci: role === 'owner',
    };
  }
  return {
    bacaPos: 'Terbatas Shift',
    approve: 'Ditolak',
    ubahPolicy: 'Ditolak',
    terkunci: false,
  };
}

const akses = [
  {
    peran: 'Owner (Pak Budi)',
    bacaPos: 'Penuh',
    approve: 'Butuh PIN Owner',
    ubahPolicy: 'Diizinkan',
    terkunci: true,
  },
  {
    peran: 'Kasir Shift',
    bacaPos: 'Terbatas Shift',
    approve: 'Ditolak',
    ubahPolicy: 'Ditolak',
    terkunci: false,
  },
  {
    peran: 'Admin Gudang',
    bacaPos: 'Stok Saja',
    approve: 'Ditolak',
    ubahPolicy: 'Ditolak',
    terkunci: false,
  },
];

export function Policy({ role, session = null }: PolicyProps) {
  const izin = permissionsFor(role);
  const editable = izin.canEditPolicy;
  const [anggota, setAnggota] = useState<UserItem[]>([]);
  const [undangan, setUndangan] = useState<InvitationItem[]>([]);
  const [galat, setGalat] = useState<string | null>(null);

  useEffect(() => {
    if (!session) {
      setAnggota([]);
      setUndangan([]);
      return;
    }
    let batal = false;
    Promise.all([listUsersRequest(), listInvitationsRequest()])
      .then(([users, invites]) => {
        if (batal) return;
        setAnggota(users);
        setUndangan(invites);
        setGalat(null);
      })
      .catch(() => {
        if (!batal) {
          setGalat('Gagal memuat data hak akses dari server.');
        }
      });
    return () => {
      batal = true;
    };
  }, [session]);

  const baris =
    anggota.length > 0
      ? anggota.map((u) => ({
          peran: `${u.role === 'owner' ? 'Owner' : u.role === 'admin' ? 'Admin' : 'Staff'} (${u.name})`,
          ...barisUntukPeran(u.role),
        }))
      : akses;
  const namaUsaha = session?.store?.name ?? 'Warung Bakso Berkah';

  const [diskon, setDiskon] = useState('20');
  const [po, setPo] = useState('500000');
  const [wa, setWa] = useState('10');
  const [readOnly, setReadOnly] = useState(true);
  const [alertBiaya, setAlertBiaya] = useState('25000');

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-5 sm:py-5">
          <div className="flex min-w-0 flex-col gap-1">
            <span className="font-label text-xs text-muted-foreground">
              Workspace Identity
            </span>
            <h1 className="break-words font-title text-fluid-page font-semibold tracking-tight text-foreground">
              {namaUsaha}
            </h1>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="emerald">
                <LockIcon className="size-3" />
                Enkripsi lokal aktif
              </Badge>
              <Badge tone="blue">
                <ShieldCheckIcon className="size-3" />
                Otoritas Penuh
              </Badge>
              <Badge tone="slate">
                <HashIcon className="size-3" />
                Integritas Hash
              </Badge>
            </div>
          </div>
          <span className="font-label text-xs text-muted-foreground">
            2 agen aktif • 5 aturan otonomi
          </span>
        </div>
      </Card>

      <Card>
        <CardHeader
          subtitle="Berlaku ke seluruh agen. Perubahan hanya oleh Admin/Owner."
          title="Gate Rules Otonom"
        />
        {!editable ? (
          <p className="border-b bg-amber-50 px-4 py-2.5 font-sans text-xs text-amber-800 sm:px-5 dark:bg-amber-950/40 dark:text-amber-300">
            Hanya Admin/Owner yang dapat mengubah policy.
          </p>
        ) : null}

        <div className="grid gap-4 px-4 py-4 sm:px-5 lg:grid-cols-2">
          <div className="flex flex-col gap-3 rounded-md border bg-muted/40 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <div className="flex min-w-0 items-center gap-2">
              <PercentIcon className="size-4 shrink-0 text-muted-foreground" />
              <div className="flex min-w-0 flex-col">
                <label
                  className="font-title text-sm font-semibold text-foreground"
                  htmlFor="batas-diskon"
                >
                  Batas Diskon Kasir
                </label>
                <span className="font-sans text-xs text-muted-foreground">
                  POS &amp; Audit Agent • wajib PIN Owner
                </span>
              </div>
            </div>
            <SelectBasic
              className="w-full sm:w-36"
              disabled={!editable}
              id="batas-diskon"
              onChange={(e) => setDiskon(e.target.value)}
              value={diskon}
            >
              <option value="10">10% / struk</option>
              <option value="20">20% / struk</option>
              <option value="30">30% / struk</option>
              <option value="50">50% / struk</option>
            </SelectBasic>
          </div>

          <div className="flex flex-col gap-3 rounded-md border bg-muted/40 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <div className="flex min-w-0 items-center gap-2">
              <ReceiptTextIcon className="size-4 shrink-0 text-muted-foreground" />
              <div className="flex min-w-0 flex-col">
                <label
                  className="font-title text-sm font-semibold text-foreground"
                  htmlFor="batas-po"
                >
                  Batas Nilai PO Pemasok
                </label>
                <span className="font-sans text-xs text-muted-foreground">
                  Inventory Agent • wajib PIN Owner
                </span>
              </div>
            </div>
            <SelectBasic
              className="w-full sm:w-40"
              disabled={!editable}
              id="batas-po"
              onChange={(e) => setPo(e.target.value)}
              value={po}
            >
              <option value="250000">Rp 250.000</option>
              <option value="500000">Rp 500.000</option>
              <option value="1000000">Rp 1.000.000</option>
            </SelectBasic>
          </div>

          <div className="flex flex-col gap-3 rounded-md border bg-muted/40 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <div className="flex min-w-0 items-center gap-2">
              <MegaphoneIcon className="size-4 shrink-0 text-muted-foreground" />
              <div className="flex min-w-0 flex-col">
                <label
                  className="font-title text-sm font-semibold text-foreground"
                  htmlFor="batas-wa"
                >
                  Batas Broadcast WhatsApp
                </label>
                <span className="font-sans text-xs text-muted-foreground">
                  Sales &amp; WA Agent • cegah kirim ganda
                </span>
              </div>
            </div>
            <SelectBasic
              className="w-full sm:w-36"
              disabled={!editable}
              id="batas-wa"
              onChange={(e) => setWa(e.target.value)}
              value={wa}
            >
              <option value="5">5 kontak</option>
              <option value="10">10 kontak</option>
              <option value="25">25 kontak</option>
            </SelectBasic>
          </div>

          <div className="flex flex-col gap-3 rounded-md border bg-muted/40 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <div className="flex min-w-0 items-center gap-2">
              <WalletIcon className="size-4 shrink-0 text-muted-foreground" />
              <div className="flex min-w-0 flex-col">
                <label
                  className="font-title text-sm font-semibold text-foreground"
                  htmlFor="alert-biaya"
                >
                  Alert Biaya Harian
                </label>
                <span className="font-sans text-xs text-muted-foreground">
                  Pay-as-you-go • notifikasi saja
                </span>
              </div>
            </div>
            <SelectBasic
              className="w-full sm:w-36"
              disabled={!editable}
              id="alert-biaya"
              onChange={(e) => setAlertBiaya(e.target.value)}
              value={alertBiaya}
            >
              <option value="15000">Rp 15.000/hr</option>
              <option value="25000">Rp 25.000/hr</option>
              <option value="50000">Rp 50.000/hr</option>
            </SelectBasic>
          </div>

          <div className="flex flex-col gap-3 rounded-md border bg-muted/40 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4 lg:col-span-2">
            <div className="flex min-w-0 items-center gap-2">
              <LockIcon className="size-4 shrink-0 text-muted-foreground" />
              <div className="flex min-w-0 flex-col">
                <span className="font-title text-sm font-semibold text-foreground">
                  Kunci Mode Read-Only Lokal
                </span>
                <span className="font-sans text-xs text-muted-foreground">
                  Anti ubah/hapus database Kasir lokal
                </span>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Badge tone="emerald">Terkunci</Badge>
              <Switch
                checked={readOnly}
                disabled={!editable}
                label="Kunci Mode Read-Only Lokal"
                onCheckedChange={setReadOnly}
              />
            </div>
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader
          action={
            <ButtonSecondary disabled={!editable} type="button">
              Peran Baru
            </ButtonSecondary>
          }
          subtitle={
            undangan.length > 0
              ? `Hak akses per peran. ${undangan.length} undangan menunggu.`
              : 'Hak akses per peran untuk data lokal dan keputusan gate.'
          }
          title="Access Rights (RBAC)"
        />
        {galat ? (
          <p
            className="border-b bg-amber-50 px-4 py-2.5 font-sans text-xs text-amber-800 sm:px-5 dark:bg-amber-950/40 dark:text-amber-300"
            role="alert"
          >
            {galat}
          </p>
        ) : null}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left">
            <thead>
              <tr className="border-b font-label text-xs text-muted-foreground">
                <th className="px-5 py-2 font-normal">Peran</th>
                <th className="px-5 py-2 font-normal">Baca POS Lokal</th>
                <th className="px-5 py-2 font-normal">Approve Gate &amp; PIN</th>
                <th className="px-5 py-2 font-normal">Ubah Policy</th>
              </tr>
            </thead>
            <tbody>
              {baris.map((a) => (
                <tr
                  className="border-b last:border-0 font-sans text-sm text-foreground"
                  key={a.peran}
                >
                  <td className="px-5 py-2.5">
                    <span className="inline-flex items-center gap-1.5">
                      {a.terkunci ? (
                        <LockIcon className="size-3.5 text-muted-foreground" />
                      ) : null}
                      {a.peran}
                    </span>
                  </td>
                  <td className="px-5 py-2.5 text-muted-foreground">
                    {a.bacaPos}
                  </td>
                  <td className="px-5 py-2.5 text-muted-foreground">
                    {a.approve}
                  </td>
                  <td className="px-5 py-2.5 text-muted-foreground">
                    {a.ubahPolicy}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <CardHeader
          subtitle="Keamanan PIN dan identitas perangkat ini."
          title="Critical Security"
        />
        <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-md border bg-muted/40">
              <MonitorIcon className="size-4 text-muted-foreground" />
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="font-label text-xs text-foreground">
                LAPTOP-KASIR-01
              </span>
              <Badge tone="emerald">
                <KeyRoundIcon className="size-3" />
                PIN 4-Digit Aktif
              </Badge>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ButtonSecondary disabled={!editable} type="button">
              Ubah PIN Owner
            </ButtonSecondary>
            <ButtonDanger disabled={!editable} type="button">
              Putuskan Desktop
            </ButtonDanger>
          </div>
        </div>
      </Card>
    </div>
  );
}
