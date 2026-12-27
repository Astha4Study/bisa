import {
  ActivityIcon,
  AlertTriangleIcon,
  BarChart3Icon,
  CpuIcon,
  DatabaseIcon,
  FileSearchIcon,
  LayoutGridIcon,
  MenuIcon,
  MonitorSmartphoneIcon,
  ReceiptTextIcon,
  ShieldCheckIcon,
  XIcon,
} from 'lucide-react';
import { useState } from 'react';
import { Logo } from '@/components/logo';
import { ThemeSwitcher } from '@/components/theme-switcher';
import { ButtonPrimary, ButtonSecondary } from '@/components/pixel-button';
import { Badge, Card, CardHeader } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { ApprovalGate } from '../workspace/ApprovalGate';
import { AuditLog } from '../workspace/AuditLog';
import { DesktopSync } from '../workspace/DesktopSync';

const menuAdmin = [
  { key: 'overview', label: 'Overview & Usage', icon: LayoutGridIcon },
  { key: 'kasir', label: 'Kasir POS', icon: ReceiptTextIcon },
  { key: 'sync', label: 'Desktop Sync (.exe)', icon: MonitorSmartphoneIcon },
  { key: 'audit', label: 'Audit Log', icon: FileSearchIcon },
  { key: 'approval', label: 'Approval Gate', icon: ShieldCheckIcon },
];

// REFERENSI DUMMY: ganti dengan data backend saat endpoint POS/stok tersedia.
const stokKritis = [
  { nama: 'Bakso Urat', sisa: '8 porsi', status: 'Kritis' },
  { nama: 'Mie Ayam', sisa: '12 porsi', status: 'Kritis' },
  { nama: 'Teh Botol', sisa: '14 botol', status: 'Perlu Restock' },
];

const pembayaran = [
  { label: 'QRIS', nilai: 58, warna: 'bg-emerald-500' },
  { label: 'Tunai', nilai: 32, warna: 'bg-blue-500' },
  { label: 'Transfer', nilai: 10, warna: 'bg-amber-500' },
];

function AdminDashboard() {
  return (
    <>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        {[
          { label: 'Total Transaksi', value: '184', hint: 'hari ini', icon: ReceiptTextIcon },
          { label: 'Pemakaian Agen AI', value: '1,24 jt', hint: 'token / 5 jt', icon: CpuIcon },
          { label: 'Sumber Data Lokal', value: '3', hint: 'aktif & sinkron', icon: DatabaseIcon },
          { label: 'Stok Kritis', value: '3', hint: 'perlu restock', icon: AlertTriangleIcon },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Card className="p-5" key={item.label}>
              <div className="flex items-center justify-between">
                <span className="font-label text-xs text-muted-foreground">{item.label}</span>
                <Icon className="size-4 text-muted-foreground" />
              </div>
              <p className="mt-1 font-title text-fluid-metric font-semibold">{item.value}</p>
              <span className="font-sans text-xs text-muted-foreground">{item.hint}</span>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            action={<Badge tone="emerald">Live</Badge>}
            subtitle="Ringkasan performa usaha hari ini"
            title="Overview & Usage"
          />
          <div className="flex flex-col gap-4 p-5">
            <div className="flex items-end gap-2">
              {[42, 58, 46, 72, 64, 88, 76].map((nilai, index) => (
                <div className="flex flex-1 flex-col items-center gap-1" key={index}>
                  <div className="w-full rounded-t bg-blue-500/80" style={{ height: `${nilai * 1.4}px` }} />
                  <span className="font-label text-[10px] text-muted-foreground">
                    {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'][index]}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2 font-sans text-xs text-muted-foreground">
              <BarChart3Icon className="size-4" />
              Omzet minggu ini Rp 8.420.000 · naik 9% dari minggu lalu
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader subtitle="Proporsi metode bayar" title="Distribusi Pembayaran" />
          <div className="flex flex-col gap-3 p-5">
            {pembayaran.map((item) => (
              <div className="flex flex-col gap-1" key={item.label}>
                <div className="flex justify-between font-sans text-sm">
                  <span>{item.label}</span>
                  <span className="font-semibold">{item.nilai}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div className={cn('h-full rounded-full', item.warna)} style={{ width: `${item.nilai}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader
            action={<Badge tone="red">3 item</Badge>}
            subtitle="Stok ≤ 15 porsi"
            title="Perlu Restock Segera"
          />
          <div className="flex flex-col divide-y">
            {stokKritis.map((item) => (
              <div className="flex items-center justify-between px-5 py-3" key={item.nama}>
                <div>
                  <p className="font-title text-sm font-semibold">{item.nama}</p>
                  <span className="font-sans text-xs text-muted-foreground">Sisa {item.sisa}</span>
                </div>
                <Badge tone={item.status === 'Kritis' ? 'red' : 'amber'}>{item.status}</Badge>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader
            action={<Badge tone="emerald">Terhubung</Badge>}
            subtitle="Perangkat lokal tersinkron"
            title="BISA Desktop Sync (.exe)"
          />
          <div className="flex flex-col gap-3 p-5">
            <div className="flex items-center gap-3 rounded-md border bg-muted/40 p-3">
              <ActivityIcon className="size-5 text-emerald-600" />
              <div className="flex flex-col">
                <span className="font-title text-sm font-semibold">Kasir Utama</span>
                <span className="font-sans text-xs text-muted-foreground">Sinkron terakhir 2 menit lalu</span>
              </div>
            </div>
            <ButtonSecondary className="w-full">Buka Pengaturan Perangkat</ButtonSecondary>
            <ButtonSecondary className="w-full">Lihat Audit Log</ButtonSecondary>
          </div>
        </Card>
      </div>
    </>
  );
}

function AdminKasirPage() {
  return (
    <>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card className="p-5">
          <span className="font-label text-xs text-muted-foreground">Pesanan Aktif</span>
          <p className="mt-1 font-title text-fluid-metric font-semibold">3</p>
        </Card>
        <Card className="p-5">
          <span className="font-label text-xs text-muted-foreground">Omzet Shift</span>
          <p className="mt-1 font-title text-fluid-metric font-semibold">Rp 1.240.000</p>
        </Card>
        <Card className="p-5">
          <span className="font-label text-xs text-muted-foreground">Transaksi Hari Ini</span>
          <p className="mt-1 font-title text-fluid-metric font-semibold">184</p>
        </Card>
      </div>
      <Card>
        <CardHeader
          action={<ButtonPrimary>Pesanan Baru</ButtonPrimary>}
          subtitle="Akses kasir penuh untuk admin"
          title="Kasir POS Mandiri"
        />
        <div className="flex flex-col divide-y">
          {[
            ['Meja 04', '2x Bakso Urat + 1x Es Teh', 'Rp 46.000', 'Dimasak'],
            ['Meja 07', '1x Mie Ayam + 2x Teh Botol', 'Rp 38.000', 'Siap Saat'],
            ['Meja 02', '3x Bakso Halus', 'Rp 60.000', 'Menunggu'],
          ].map(([meja, item, total, status]) => (
            <div className="flex items-center justify-between px-5 py-4" key={meja}>
              <div>
                <p className="font-title text-sm font-semibold">{meja}</p>
                <span className="font-sans text-xs text-muted-foreground">{item}</span>
              </div>
              <div className="flex items-center gap-3">
                <Badge tone="amber">{status}</Badge>
                <span className="font-label text-sm">{total}</span>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}

interface AdminWorkspaceProps {
  namaUsaha: string;
}

export function AdminWorkspace({ namaUsaha }: AdminWorkspaceProps) {
  const [aktif, setAktif] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  function pilihMenu(key: string) {
    setAktif(key);
    setSidebarOpen(false);
  }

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
            Kasir POS Mandiri
          </span>
          <p className="truncate font-title text-sm font-semibold text-foreground">{namaUsaha}</p>
        </div>
        <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-4">
          {menuAdmin.map((item) => {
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
              </button>
            );
          })}
        </nav>
        <div className="flex items-center justify-between border-t px-4 py-4">
          <Badge tone="amber">Admin</Badge>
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
              <span className="font-label text-[10px] text-muted-foreground">Mode Admin</span>
              <span className="truncate font-title text-sm font-semibold text-foreground">
                Kasir POS Mandiri (Full Akses)
              </span>
            </div>
          </div>
          <Badge className="shrink-0" tone="emerald">Akses Penuh</Badge>
        </header>

        <main className="bg-grid flex-1 overflow-y-auto">
          <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 sm:py-6">
            {aktif === 'overview' ? <AdminDashboard /> : null}
            {aktif === 'kasir' ? <AdminKasirPage /> : null}
            {aktif === 'sync' ? <DesktopSync role="admin" /> : null}
            {aktif === 'audit' ? <AuditLog role="admin" /> : null}
            {aktif === 'approval' ? <ApprovalGate role="admin" /> : null}
          </div>
        </main>
      </div>
    </div>
  );
}
