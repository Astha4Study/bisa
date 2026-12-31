import {
  CheckCircle2Icon,
  ClipboardCheckIcon,
  FileSearchIcon,
  LayoutDashboardIcon,
  MenuIcon,
  ReceiptTextIcon,
  SettingsIcon,
  UserPlusIcon,
  UsersIcon,
  WalletIcon,
  XIcon,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ApprovalPinDialog } from '@/components/approval-pin-dialog';
import { Logo } from '@/components/logo';
import { ThemeSwitcher } from '@/components/theme-switcher';
import { ButtonPrimary, ButtonSecondary } from '@/components/pixel-button';
import { Badge, Card, CardHeader } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import {
  createInvitationRequest,
  type InvitationItem,
  type JoinRequest,
  listInvitationsRequest,
  listJoinRequestsRequest,
  listUsersRequest,
  reviewJoinRequestRequest,
  type UserItem,
} from '@/lib/api';
import { validateApprovalPin } from '@/lib/gate';
import { ApprovalGate } from '../workspace/ApprovalGate';
import { AuditLog } from '../workspace/AuditLog';
import { Overview } from '../workspace/Overview';
import { Policy } from '../workspace/Policy';

const menuOwner = [
  { key: 'pantau', label: 'Pantau & Karyawan', icon: UsersIcon },
  { key: 'overview', label: 'Overview & Usage', icon: LayoutDashboardIcon },
  { key: 'approval', label: 'Approval Gate', icon: ClipboardCheckIcon },
  { key: 'audit', label: 'Audit Log', icon: FileSearchIcon },
  { key: 'policy', label: 'Pengaturan Policy', icon: SettingsIcon },
];

// REFERENSI DUMMY (tidak dipakai): data karyawan kini diambil dari GET /api/v1/users.
// const karyawan = [
//   { nama: 'Budi Santoso', posisi: 'Kasir Shift Pagi', status: 'Aktif' },
//   { nama: 'Siti Aminah', posisi: 'Admin Gudang', status: 'Aktif' },
//   { nama: 'Andi Saputra', posisi: 'Kasir Shift Malam', status: 'Undangan' },
// ];

const transaksiLive = [
  { id: '#TRX-2041', item: '2x Bakso Urat + Es Teh', total: 'Rp 46.000', waktu: '10:42' },
  { id: '#TRX-2040', item: '1x Mie Ayam + 2x Teh Botol', total: 'Rp 38.000', waktu: '10:35' },
  { id: '#TRX-2039', item: '3x Bakso Halus', total: 'Rp 60.000', waktu: '10:21' },
];


function PantauDashboard({
  users,
  invitations,
  joinRequests,
  joinRequestsOpen,
  joinRequestsLoading,
  joinRequestsError,
  reviewingJoinRequestId,
  onRefresh,
  onToggleJoinRequests,
  onMintaPin,
}: {
  users: UserItem[];
  invitations: InvitationItem[];
  joinRequests: JoinRequest[];
  joinRequestsOpen: boolean;
  joinRequestsLoading: boolean;
  joinRequestsError: string | null;
  reviewingJoinRequestId: string | null;
  onRefresh: () => void;
  onToggleJoinRequests: () => void;
  onMintaPin: (id: string, decision: 'approve' | 'reject') => void;
}) {
  const [disalin, setDisalin] = useState(false);
  const [email, setEmail] = useState('');
  const [permissions, setPermissions] = useState<string[]>(['stok', 'transaksi']);
  const [link, setLink] = useState<string | null>(null);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [mengirim, setMengirim] = useState(false);

  function togglePermission(key: string) {
    setPermissions((prev) => (prev.includes(key) ? prev.filter((p) => p !== key) : [...prev, key]));
  }

  async function buatUndangan() {
    setInviteError(null);
    setMengirim(true);
    try {
      const invitation = await createInvitationRequest(email.trim(), permissions);
      setLink(invitation.link ?? null);
      setEmail('');
      onRefresh();
    } catch (error) {
      setInviteError(error instanceof Error ? error.message : 'Gagal membuat undangan.');
    } finally {
      setMengirim(false);
    }
  }


  return (
    <>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <Card className="p-5">
          <span className="font-label text-xs text-muted-foreground">Antrean Gabung Staf</span>
          <p className="mt-1 font-title text-fluid-metric font-semibold">{joinRequests.length}</p>
          <span
            className={cn(
              'font-sans text-xs',
              joinRequests.length > 0 ? 'text-amber-600' : 'text-emerald-600',
            )}
          >
            {joinRequests.length > 0 ? 'menunggu persetujuan owner' : 'semua sudah ditinjau'}
          </span>
        </Card>
        <Card className="p-5">
          <span className="font-label text-xs text-muted-foreground">Karyawan Aktif</span>
          <p className="mt-1 font-title text-fluid-metric font-semibold">{users.filter((u) => u.is_active).length}</p>
          <span className="font-sans text-xs text-muted-foreground">{invitations.length} undangan tercatat</span>
        </Card>
        <Card className="p-5">
          <span className="font-label text-xs text-muted-foreground">Pemakaian Agen</span>
          <p className="mt-1 font-title text-fluid-metric font-semibold">1,24 jt</p>
          <span className="font-sans text-xs text-muted-foreground">dari kuota 5 jt</span>
        </Card>
        <Card className="p-5">
          <span className="font-label text-xs text-muted-foreground">Sinkronisasi</span>
          <p className="mt-1 font-title text-fluid-metric font-semibold">Aktif</p>
          <span className="font-sans text-xs text-emerald-600">2 menit lalu</span>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            action={<Badge tone="emerald">Undangan Staff</Badge>}
            subtitle="Undang staff lewat email + izin; link berlaku 24 jam dan sekali pakai"
            title="Penerimaan Karyawan"
          />
          <div className="flex flex-col gap-3 p-5">
            <div className="flex flex-wrap items-center gap-2">
              <input
                className="h-10 flex-1 rounded-sm border bg-background px-3 font-sans text-sm"
                onChange={(event) => setEmail(event.target.value)}
                placeholder="email staff"
                type="email"
                value={email}
              />
              <ButtonPrimary disabled={mengirim || !email.trim()} onClick={buatUndangan}>
                {mengirim ? 'Mengirim…' : 'Undang Staff'}
              </ButtonPrimary>
            </div>
            <div className="flex flex-wrap gap-3 font-sans text-xs">
              {['stok', 'transaksi', 'tagihan'].map((permission) => (
                <label className="inline-flex items-center gap-1.5" key={permission}>
                  <input
                    checked={permissions.includes(permission)}
                    onChange={() => togglePermission(permission)}
                    type="checkbox"
                  />
                  {permission}
                </label>
              ))}
            </div>
            {inviteError ? <span className="font-sans text-xs text-red-600">{inviteError}</span> : null}
            {link ? (
              <div className="flex flex-col gap-2 rounded-md border bg-muted/30 p-3">
                <code className="break-all font-mono text-xs">{link}</code>
                <div className="flex items-center gap-2">
                  <ButtonSecondary
                    onClick={async () => {
                      await navigator.clipboard.writeText(link);
                      setDisalin(true);
                      setTimeout(() => setDisalin(false), 1800);
                    }}
                  >
                    {disalin ? 'Link tersalin' : 'Salin Link'}
                  </ButtonSecondary>
                  <span className="font-sans text-xs text-muted-foreground">Kirim link ini ke staff.</span>
                </div>
              </div>
            ) : null}
            <span className="font-sans text-[11px] text-muted-foreground">Kode toko referensi: #UMKM-042</span>
          </div>
        </Card>
        <Card>
          <CardHeader
            action={
              <Badge tone={joinRequests.length > 0 ? 'amber' : 'emerald'}>
                {joinRequests.length} menunggu
              </Badge>
            }
            subtitle="Tinjau staf yang mendaftar melalui link undangan"
            title="Permintaan Bergabung"
          />
          <div className="flex flex-col gap-3 p-5">
            <p className="font-sans text-sm text-muted-foreground">
              Permintaan hanya mendapat akses workspace setelah disetujui owner. Antrean ini
              menyegarkan sendiri setiap 15 detik.
            </p>
            <div className="flex items-center gap-2">
              <ButtonSecondary className="flex-1" onClick={onToggleJoinRequests}>
                {joinRequestsOpen ? 'Tutup Antrean' : 'Buka Antrean Approval'}
              </ButtonSecondary>
              <ButtonSecondary onClick={onRefresh}>Muat ulang</ButtonSecondary>
            </div>
          </div>
          {joinRequestsOpen ? (
            <div className="flex flex-col gap-3 border-t p-5">
              {joinRequestsLoading ? (
                <p className="font-sans text-sm text-muted-foreground">Memuat permintaan…</p>
              ) : null}
              {joinRequestsError ? (
                <p className="font-sans text-sm text-red-600" role="alert">
                  {joinRequestsError}
                </p>
              ) : null}
              {!joinRequestsLoading && !joinRequestsError && joinRequests.length === 0 ? (
                <p className="font-sans text-sm text-muted-foreground">
                  Belum ada permintaan bergabung yang menunggu.
                </p>
              ) : null}
              {joinRequests.map((request) => (
                <div
                  className="flex flex-col gap-3 rounded-md border bg-muted/30 p-3 sm:flex-row sm:items-center sm:justify-between"
                  key={request.id}
                >
                  <div className="flex flex-col gap-0.5">
                    <p className="font-title text-sm font-semibold">{request.name}</p>
                    <span className="font-sans text-xs text-muted-foreground">
                      {request.email} · meminta bergabung{' '}
                      {new Date(request.requested_at).toLocaleString('id-ID')}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <ButtonPrimary
                      disabled={reviewingJoinRequestId !== null}
                      onClick={() => onMintaPin(request.id, 'approve')}
                    >
                      {reviewingJoinRequestId === request.id ? 'Memproses…' : 'Setujui'}
                    </ButtonPrimary>
                    <ButtonSecondary
                      disabled={reviewingJoinRequestId !== null}
                      onClick={() => onMintaPin(request.id, 'reject')}
                    >
                      Tolak
                    </ButtonSecondary>
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader
            action={<Badge tone="emerald">Live</Badge>}
            subtitle="Transaksi kasir yang masuk hari ini"
            title="Pantauan Transaksi Kasir"
          />
          <div className="flex flex-col divide-y">
            {transaksiLive.map((row) => (
              <div className="flex items-center justify-between px-5 py-3" key={row.id}>
                <div>
                  <p className="font-title text-sm font-semibold">{row.item}</p>
                  <span className="font-sans text-xs text-muted-foreground">
                    {row.id} · {row.waktu}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone="emerald">Selesai</Badge>
                  <span className="font-label text-sm">{row.total}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <CardHeader subtitle="Anggota tim yang terdaftar di usaha" title="Daftar Karyawan Terdaftar" />
          <div className="flex flex-col divide-y">
            {users.length === 0 ? (
              <div className="px-5 py-4 font-sans text-sm text-muted-foreground">Belum ada karyawan terdaftar.</div>
            ) : (
              users.map((row) => (
                <div className="flex items-center justify-between px-5 py-3" key={row.id}>
                  <div className="flex items-center gap-3">
                    <div className="flex size-8 items-center justify-center rounded-full bg-muted font-label text-xs">
                      {(row.name || row.email).slice(0, 1).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-title text-sm font-semibold">{row.name}</p>
                      <span className="font-sans text-xs text-muted-foreground">{row.email} · {row.role}</span>
                    </div>
                  </div>
                  <Badge tone={row.is_active ? 'emerald' : 'red'}>{row.is_active ? 'Aktif' : 'Nonaktif'}</Badge>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader subtitle="Distribusi pembayaran dan pemakaian agen shift ini" title="Ringkasan Operasional" />
        <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-3">
          <div className="flex items-center gap-3 rounded-md border bg-muted/30 p-3">
            <WalletIcon className="size-5 text-emerald-600" />
            <div>
              <p className="font-title text-sm font-semibold">QRIS 58%</p>
              <span className="font-sans text-xs text-muted-foreground">Tunai 32% · Transfer 10%</span>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-md border bg-muted/30 p-3">
            <CheckCircle2Icon className="size-5 text-blue-600" />
            <div>
              <p className="font-title text-sm font-semibold">Agen AI Aktif</p>
              <span className="font-sans text-xs text-muted-foreground">128 eksekusi minggu ini</span>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-md border bg-muted/30 p-3">
            <ReceiptTextIcon className="size-5 text-amber-600" />
            <div>
              <p className="font-title text-sm font-semibold">Omzet Hari Ini</p>
              <span className="font-sans text-xs text-muted-foreground">Rp 1.240.000</span>
            </div>
          </div>
        </div>
      </Card>
    </>
  );
}

interface OwnerWorkspaceProps {
  namaUsaha: string;
}

export function OwnerWorkspace({ namaUsaha }: OwnerWorkspaceProps) {
  const [aktif, setAktif] = useState('pantau');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [users, setUsers] = useState<UserItem[]>([]);
  const [invitations, setInvitations] = useState<InvitationItem[]>([]);
  const [joinRequests, setJoinRequests] = useState<JoinRequest[]>([]);
  const [joinRequestsOpen, setJoinRequestsOpen] = useState(false);
  const [joinRequestsLoading, setJoinRequestsLoading] = useState(false);
  const [joinRequestsError, setJoinRequestsError] = useState<string | null>(null);
  const [reviewingJoinRequestId, setReviewingJoinRequestId] = useState<string | null>(null);
  const [notifikasi, setNotifikasi] = useState<string | null>(null);
  const [pinDialog, setPinDialog] = useState<{
    id: string;
    decision: 'approve' | 'reject';
    name: string;
  } | null>(null);
  const [pinGalat, setPinGalat] = useState<string | null>(null);
  const joinRequestCountRef = useRef(0);

  const refreshJoinRequests = useCallback(async (tampilkanLoading = false) => {
    if (tampilkanLoading) setJoinRequestsLoading(true);
    setJoinRequestsError(null);
    try {
      const daftar = await listJoinRequestsRequest();
      setJoinRequests(daftar);
      const sebelumnya = joinRequestCountRef.current;
      if (daftar.length > sebelumnya) {
        setJoinRequestsOpen(true);
        const baru = sebelumnya === 0 ? daftar.length : daftar.length - sebelumnya;
        setNotifikasi(
          `${baru} staf menunggu persetujuan bergabung. Tinjau di menu Pantau & Karyawan.`,
        );
      } else if (daftar.length < sebelumnya) {
        setNotifikasi(null);
      } else if (daftar.length === 0) {
        setNotifikasi(null);
      }
      joinRequestCountRef.current = daftar.length;
    } catch (error) {
      setJoinRequestsError(
        error instanceof Error ? error.message : 'Gagal memuat antrean bergabung.',
      );
    } finally {
      if (tampilkanLoading) setJoinRequestsLoading(false);
    }
  }, []);

  const refreshTeam = useCallback(
    async (tampilkanLoading = false) => {
      void listUsersRequest().then(setUsers).catch(() => undefined);
      void listInvitationsRequest().then(setInvitations).catch(() => undefined);
      await refreshJoinRequests(tampilkanLoading);
    },
    [refreshJoinRequests],
  );

  function pilihMenu(key: string) {
    setAktif(key);
    setSidebarOpen(false);
  }

  function toggleJoinRequests() {
    const akanDibuka = !joinRequestsOpen;
    setJoinRequestsOpen(akanDibuka);
    if (akanDibuka) void refreshJoinRequests(true);
  }

  function mintaPinJoinRequest(id: string, decision: 'approve' | 'reject') {
    const request = joinRequests.find((item) => item.id === id);
    setPinGalat(null);
    setPinDialog({ id, decision, name: request?.name ?? 'staf ini' });
  }

  async function konfirmasiPinJoinRequest(pin: string) {
    if (!pinDialog) return;
    const hasil = validateApprovalPin(
      'owner',
      pin,
      pinDialog.decision === 'approve' ? 'join-approve' : 'join-reject',
    );
    if (!hasil.ok) {
      setPinGalat(hasil.error);
      return;
    }
    const { id, decision } = pinDialog;
    setPinDialog(null);
    setPinGalat(null);
    await reviewJoinRequest(id, decision);
  }

  async function reviewJoinRequest(id: string, decision: 'approve' | 'reject') {
    setReviewingJoinRequestId(id);
    setJoinRequestsError(null);
    try {
      await reviewJoinRequestRequest(id, decision);
      await refreshJoinRequests(true);
      if (decision === 'approve') {
        void listUsersRequest().then(setUsers).catch(() => undefined);
      }
    } catch (error) {
      setJoinRequestsError(error instanceof Error ? error.message : 'Gagal memproses permintaan.');
    } finally {
      setReviewingJoinRequestId(null);
    }
  }

  useEffect(() => {
    void refreshTeam(true);

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') void refreshTeam();
    }, 15000);

    function segarkanSaatAktif() {
      if (document.visibilityState === 'visible') void refreshTeam();
    }

    window.addEventListener('focus', segarkanSaatAktif);
    document.addEventListener('visibilitychange', segarkanSaatAktif);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', segarkanSaatAktif);
      document.removeEventListener('visibilitychange', segarkanSaatAktif);
    };
  }, [refreshTeam]);

  return (
    <div className="relative flex h-screen overflow-hidden bg-background">
      {sidebarOpen ? (
        <button
          aria-label="Tutup panel menu"
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          type="button"
        />
      ) : null}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col border-r bg-background transition-transform duration-200 lg:static lg:z-auto lg:translate-x-0 lg:transition-none',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-14 items-center justify-between border-b px-4">
          <Logo />
          <button
            aria-label="Tutup menu"
            className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition hover:bg-muted hover:text-foreground lg:hidden"
            onClick={() => setSidebarOpen(false)}
            type="button"
          >
            <XIcon className="size-4" />
          </button>
        </div>
        <div className="border-b px-4 py-3">
          <span className="font-label text-[10px] tracking-wide text-muted-foreground">
            Workspace Owner
          </span>
          <p className="truncate font-title text-sm font-semibold text-foreground">
            {namaUsaha}
          </p>
        </div>
        <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-4">
          {menuOwner.map((item) => {
            const Icon = item.icon;
            const selected = aktif === item.key;
            return (
              <button
                className={cn(
                  'flex items-center gap-2 rounded-md px-2 py-2 text-left font-sans text-sm transition',
                  selected
                    ? 'bg-muted font-semibold text-foreground'
                    : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                )}
                key={item.key}
                onClick={() => pilihMenu(item.key)}
                type="button"
              >
                <Icon className="size-4" />
                {item.label}
                {item.key === 'pantau' && joinRequests.length > 0 ? (
                  <span className="ml-auto rounded-full bg-amber-100 px-1.5 font-label text-[10px] text-amber-800 dark:bg-amber-900/60 dark:text-amber-200">
                    {joinRequests.length}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>
        <div className="flex items-center justify-between border-t px-4 py-4">
          <Badge tone="blue">Owner</Badge>
          <ThemeSwitcher />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              aria-label="Buka menu"
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition hover:bg-muted hover:text-foreground lg:hidden"
              onClick={() => setSidebarOpen(true)}
              type="button"
            >
              <MenuIcon className="size-4" />
            </button>
            <div className="flex min-w-0 flex-col">
              <span className="font-label text-[10px] text-muted-foreground">
                Beranda Owner
              </span>
              <h1 className="truncate font-title text-sm font-semibold text-foreground">
                Pantau Usaha &amp; Terima Karyawan — {namaUsaha}
              </h1>
            </div>
          </div>
          <span className="hidden shrink-0 font-label text-xs text-muted-foreground sm:inline">
            {namaUsaha}
          </span>
        </header>

        <main className="bg-grid flex-1 overflow-y-auto">
          <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 sm:py-6">
            {joinRequests.length > 0 ? (
              <div
                className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-amber-300 bg-amber-50 px-4 py-3 dark:border-amber-900 dark:bg-amber-950/50"
                role="status"
              >
                <div className="flex items-center gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/70 dark:text-amber-200">
                    <UserPlusIcon className="size-4" />
                  </span>
                  <div className="flex flex-col">
                    <p className="font-title text-sm font-semibold text-foreground">
                      {joinRequests.length} staf menunggu persetujuan bergabung
                    </p>
                    <span className="font-sans text-xs text-muted-foreground">
                      {notifikasi ?? 'Setujui atau tolak permintaan di Hak Akses & Peran.'}
                    </span>
                  </div>
                </div>
                <ButtonPrimary
                  onClick={() => {
                    setAktif('pantau');
                    setJoinRequestsOpen(true);
                  }}
                >
                  Tinjau Permintaan
                </ButtonPrimary>
              </div>
            ) : null}
            {aktif === 'pantau' ? (
              <PantauDashboard
                invitations={invitations}
                joinRequests={joinRequests}
                joinRequestsError={joinRequestsError}
                joinRequestsLoading={joinRequestsLoading}
                joinRequestsOpen={joinRequestsOpen}
                onRefresh={refreshTeam}
                onMintaPin={mintaPinJoinRequest}
                onToggleJoinRequests={toggleJoinRequests}
                reviewingJoinRequestId={reviewingJoinRequestId}
                users={users}
              />
            ) : null}
            {aktif === 'overview' ? <Overview namaUsaha={namaUsaha} role="owner" /> : null}
            {aktif === 'approval' ? <ApprovalGate role="owner" /> : null}
            {aktif === 'audit' ? <AuditLog role="owner" /> : null}
            {aktif === 'policy' ? <Policy role="owner" /> : null}
          </div>
        </main>
      </div>
      <ApprovalPinDialog
        deskripsi={
          pinDialog
            ? pinDialog.decision === 'approve'
              ? `Setujui permintaan bergabung ${pinDialog.name}. PIN Owner 4 digit diperlukan untuk mengaktifkan akses staf ini.`
              : `Tolak permintaan bergabung ${pinDialog.name}. PIN Owner 4 digit diperlukan untuk mengonfirmasi.`
            : ''
        }
        galat={pinGalat}
        judul={pinDialog?.decision === 'reject' ? 'Konfirmasi Tolak Staf' : 'Konfirmasi Setujui Staf'}
        konfirmasiLabel={pinDialog?.decision === 'reject' ? 'Tolak Permintaan' : 'Setujui Permintaan'}
        onBatal={() => {
          setPinDialog(null);
          setPinGalat(null);
        }}
        onKonfirmasi={(pin) => void konfirmasiPinJoinRequest(pin)}
        proses={reviewingJoinRequestId !== null}
        open={pinDialog !== null}
        onLupaPin={() => {
          setPinDialog(null);
          setPinGalat(null);
          setNotifikasi(
            'PIN Owner diatur saat akun pemilik dibuat. Ubah PIN lewat tombol Ubah PIN Owner di Pengaturan Policy bagian Critical Security.',
          );
        }}
      />
    </div>
  );
}
