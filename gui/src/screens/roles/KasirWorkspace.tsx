import {
  ClipboardListIcon,
  LayoutGridIcon,
  MenuIcon,
  PackageIcon,
  PlusCircleIcon,
  ReceiptTextIcon,
  SparklesIcon,
  TrendingUpIcon,
  WalletIcon,
  XIcon,
} from 'lucide-react';
import { useState } from 'react';
import { Logo } from '@/components/logo';
import { ThemeSwitcher } from '@/components/theme-switcher';
import { ButtonPrimary, ButtonSecondary } from '@/components/pixel-button';
import { Badge, Card, CardHeader } from '@/components/ui/card';
import { cn } from '@/lib/utils';

const menuKasir = [
  { key: 'kasir', label: 'Kasir', icon: LayoutGridIcon },
  { key: 'riwayat', label: 'Riwayat', icon: ReceiptTextIcon },
  { key: 'stok', label: 'Cek Stok', icon: PackageIcon },
  { key: 'omzet', label: 'Omzet Shift', icon: TrendingUpIcon },
  { key: 'paket', label: 'Saran Paket', icon: SparklesIcon },
  { key: 'menu', label: 'Menu Baru', icon: PlusCircleIcon },
];

// REFERENSI DUMMY: ganti dengan data backend saat endpoint POS/stok tersedia.
const pesanan = [
  { meja: 'Meja 04', item: '2x Bakso Urat + 1x Es Teh', status: 'Dimasak', total: 'Rp 46.000' },
  { meja: 'Meja 07', item: '1x Mie Ayam + 2x Teh Botol', status: 'Siap Saat', total: 'Rp 38.000' },
  { meja: 'Meja 02', item: '3x Bakso Halus', status: 'Menunggu', total: 'Rp 60.000' },
];

const riwayat = [
  { id: '#TRX-1041', waktu: '10:42', total: 'Rp 46.000', metode: 'QRIS' },
  { id: '#TRX-1040', waktu: '10:35', total: 'Rp 38.000', metode: 'Tunai' },
  { id: '#TRX-1039', waktu: '10:21', total: 'Rp 60.000', metode: 'QRIS' },
];

const stokBarang = [
  { nama: 'Bakso Urat', sisa: '8 porsi', status: 'Kritis' },
  { nama: 'Mie Ayam', sisa: '12 porsi', status: 'Kritis' },
  { nama: 'Teh Botol', sisa: '24 botol', status: 'Aman' },
];

export function KasirHome() {
  return (
    <>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card className="p-4 sm:p-5">
          <span className="font-label text-xs text-muted-foreground">Pesanan Aktif</span>
          <p className="mt-1 font-title text-fluid-metric font-semibold">3</p>
          <span className="font-sans text-xs text-muted-foreground">meja sedang dilayani</span>
        </Card>
        <Card className="p-4 sm:p-5">
          <span className="font-label text-xs text-muted-foreground">Omzet Shift</span>
          <p className="mt-1 font-title text-fluid-metric font-semibold">Rp 1.240.000</p>
          <span className="font-sans text-xs text-emerald-600">+12% dari shift kemarin</span>
        </Card>
        <Card className="p-4 sm:p-5">
          <span className="font-label text-xs text-muted-foreground">Tagihan Meja Terbuka</span>
          <p className="mt-1 font-title text-fluid-metric font-semibold">2</p>
          <span className="font-sans text-xs text-muted-foreground">menunggu pembayaran</span>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            action={
              <ButtonPrimary>
                <PlusCircleIcon className="size-4" /> Pesanan Baru
              </ButtonPrimary>
            }
            subtitle="Update dapur dan kasir secara langsung"
            title="Pesanan Aktif"
          />
          <div className="flex flex-col divide-y">
            {pesanan.map((row) => (
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5" key={row.meja}>
                <div className="flex min-w-0 flex-col">
                  <span className="font-title text-sm font-semibold">{row.meja}</span>
                  <span className="font-sans text-xs break-words text-muted-foreground">{row.item}</span>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <Badge tone="amber">{row.status}</Badge>
                  <span className="font-label text-sm">{row.total}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader subtitle="Status pembayaran terakhir" title="Pembayaran Berhasil" />
          <div className="flex flex-col gap-3 p-4 sm:p-5">
            <div className="flex items-center gap-3 rounded-md border border-emerald-300 bg-emerald-50 p-3 dark:border-emerald-800 dark:bg-emerald-950/40">
              <WalletIcon className="size-5 shrink-0 text-emerald-700 dark:text-emerald-300" />
              <div className="flex min-w-0 flex-col">
                <span className="font-title text-sm font-semibold">Rp 46.000 diterima</span>
                <span className="font-sans text-xs text-muted-foreground">QRIS · Meja 04</span>
              </div>
            </div>
            <ButtonSecondary className="w-full">
              <ClipboardListIcon className="size-4" /> Cetak Struk
            </ButtonSecondary>
            <ButtonSecondary className="w-full">Tutup Shift &amp; Rekonsiliasi Kas</ButtonSecondary>
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader subtitle="Transaksi yang selesai pada shift ini" title="Riwayat Transaksi Hari Ini" />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left font-sans text-sm">
            <thead className="bg-muted/40 font-label text-xs text-muted-foreground">
              <tr>
                <th className="px-5 py-3">ID</th>
                <th className="px-5 py-3">Waktu</th>
                <th className="px-5 py-3">Metode</th>
                <th className="px-5 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {riwayat.map((row) => (
                <tr key={row.id}>
                  <td className="px-5 py-3 font-label">{row.id}</td>
                  <td className="px-5 py-3">{row.waktu}</td>
                  <td className="px-5 py-3">{row.metode}</td>
                  <td className="px-5 py-3 text-right font-semibold">{row.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="border-amber-300 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-950/30">
        <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-3">
          <Badge className="shrink-0" tone="amber">Approval Gate Owner</Badge>
          <span className="font-sans text-sm text-muted-foreground">
            Aksi berisiko seperti diskon besar atau hapus transaksi akan menunggu persetujuan Owner.
          </span>
        </div>
      </Card>
    </>
  );
}

function KasirRiwayat() {
  return (
    <Card>
      <CardHeader subtitle="Semua transaksi pada shift Anda" title="Riwayat Transaksi" />
      <div className="flex flex-col divide-y">
        {riwayat.map((row) => (
          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5" key={row.id}>
            <div className="min-w-0">
              <p className="font-title text-sm font-semibold">{row.id}</p>
              <span className="font-sans text-xs text-muted-foreground">{row.waktu} · {row.metode}</span>
            </div>
            <span className="shrink-0 font-label text-sm">{row.total}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}

function KasirStok() {
  return (
    <Card>
      <CardHeader subtitle="Sisa stok hari ini" title="Cek Stok" />
      <div className="flex flex-col divide-y">
        {stokBarang.map((row) => (
          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5" key={row.nama}>
            <div className="min-w-0">
              <p className="font-title text-sm font-semibold">{row.nama}</p>
              <span className="font-sans text-xs text-muted-foreground">Sisa {row.sisa}</span>
            </div>
            <Badge className="shrink-0" tone={row.status === 'Kritis' ? 'red' : 'emerald'}>{row.status}</Badge>
          </div>
        ))}
      </div>
    </Card>
  );
}

function KasirInfo({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <Card>
      <CardHeader subtitle={subtitle} title={title} />
      <div className="p-4 font-sans text-sm text-muted-foreground sm:p-5">
        Fitur ini siap dihubungkan ke data backend berikutnya.
      </div>
    </Card>
  );
}

interface KasirWorkspaceProps {
  namaUsaha: string;
}

export function KasirWorkspace({ namaUsaha }: KasirWorkspaceProps) {
  const [aktif, setAktif] = useState('kasir');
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
            Kasir POS UMKM
          </span>
          <p className="truncate font-title text-sm font-semibold text-foreground">{namaUsaha}</p>
        </div>
        <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-4">
          {menuKasir.map((item) => {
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
          <Badge tone="blue">Staff</Badge>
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
              <span className="font-label text-[10px] text-muted-foreground">Mode Kasir</span>
              <span className="truncate font-title text-sm font-semibold text-foreground">
                Kasir POS Sederhana
              </span>
            </div>
          </div>
          <Badge className="shrink-0" tone="emerald">Shift Aktif</Badge>
        </header>

        <main className="bg-grid flex-1 overflow-y-auto">
          <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 sm:py-6">
            {aktif === 'kasir' ? <KasirHome /> : null}
            {aktif === 'riwayat' ? <KasirRiwayat /> : null}
            {aktif === 'stok' ? <KasirStok /> : null}
            {aktif === 'omzet' ? (
              <KasirInfo subtitle="Rekap omzet shift berjalan" title="Omzet Shift" />
            ) : null}
            {aktif === 'paket' ? (
              <KasirInfo subtitle="Rekomendasi paket dari agen AI" title="Saran Paket" />
            ) : null}
            {aktif === 'menu' ? (
              <KasirInfo subtitle="Tambah item menu baru" title="Menu Baru" />
            ) : null}
          </div>
        </main>
      </div>
    </div>
  );
}
