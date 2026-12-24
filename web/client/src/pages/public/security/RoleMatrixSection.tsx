import {
  CheckCircle2,
  Eye,
  FilePenLine,
  Lock,
  Shield,
  ShieldCheck,
  User,
  UserCog,
  Warehouse,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

const grid = {
  backgroundImage:
    'linear-gradient(#eef1f6 1px, transparent 1px), linear-gradient(90deg, #eef1f6 1px, transparent 1px)',
  backgroundSize: '22px 22px',
};

const roles: {
  label: string;
  badge: string;
  icon: LucideIcon;
  highlight?: boolean;
}[] = [
  {
    label: 'Owner',
    badge: 'bg-blue-50 text-blue-700',
    icon: UserCog,
    highlight: true,
  },
  {
    label: 'Kasir Shift',
    badge: 'bg-emerald-50 text-emerald-700',
    icon: User,
  },
  {
    label: 'Staf Gudang',
    badge: 'bg-amber-50 text-amber-800',
    icon: Warehouse,
  },
];

type AccessTone = 'full' | 'allowed' | 'locked' | 'view' | 'approval' | 'draft' | 'owner' | 'held';

const access: Record<AccessTone, { label: string; className: string; icon: LucideIcon }> = {
  full: {
    label: 'Penuh',
    className: 'bg-emerald-50 text-emerald-700',
    icon: CheckCircle2,
  },
  allowed: {
    label: 'Diizinkan',
    className: 'bg-emerald-50 text-emerald-700',
    icon: CheckCircle2,
  },
  locked: {
    label: 'Terkunci',
    className: 'border border-slate-200 bg-slate-50 text-slate-600',
    icon: Lock,
  },
  view: {
    label: 'Lihat Saja',
    className: 'border border-slate-200 bg-slate-50 text-slate-600',
    icon: Eye,
  },
  approval: {
    label: 'Approval Gate',
    className: 'bg-blue-50 text-blue-700',
    icon: ShieldCheck,
  },
  draft: {
    label: 'Draf Saja',
    className: 'bg-amber-50 text-amber-800',
    icon: FilePenLine,
  },
  owner: {
    label: 'Owner Only',
    className: 'bg-blue-50 text-blue-700',
    icon: ShieldCheck,
  },
  held: {
    label: 'Ditahan',
    className: 'bg-amber-50 text-amber-800',
    icon: Shield,
  },
};

const modules: {
  title: string;
  description: string;
  cells: [AccessTone, AccessTone, AccessTone];
}[] = [
  {
    title: 'Transaksi POS & Tutup Shift',
    description: 'Catat struk penjualan dan rekap kas harian',
    cells: ['full', 'allowed', 'locked'],
  },
  {
    title: 'Pantau & Update Stok Bahan',
    description: 'Cek sisa bahan baku dan catat stok masuk',
    cells: ['full', 'view', 'allowed'],
  },
  {
    title: 'Kirim PO Restock ke Pemasok',
    description: 'Susun dan kirim pesanan belanja bahan',
    cells: ['approval', 'locked', 'draft'],
  },
  {
    title: 'Kirim Pesan WhatsApp Massal',
    description: 'Pengingat faktur pelanggan & promo toko',
    cells: ['approval', 'locked', 'locked'],
  },
  {
    title: 'Ubah Harga & Diskon di Atas Batas',
    description: 'Otorisasi potongan harga manual kasir',
    cells: ['owner', 'held', 'locked'],
  },
  {
    title: 'Audit Log & Ekspor Laporan Excel',
    description: 'Rekam jejak permanen dan laba rugi',
    cells: ['full', 'locked', 'locked'],
  },
];

const headCell =
  'p-4 text-center md:p-5';

export default function RoleMatrixSection() {
  return (
    <section
      style={grid}
      className="relative flex flex-col overflow-hidden bg-white pb-16"
    >
      <div className="mx-auto w-full max-w-6xl px-5 lg:px-6">
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
          {/* Matrix Header Bar */}
          <div className="flex flex-col justify-between gap-3 border-b border-slate-200 bg-slate-50 p-6 sm:flex-row sm:items-center lg:px-8">
            <div className="flex flex-col gap-1">
              <span className="font-label text-sm text-blue-600">
                Matriks Hak Akses (RBAC)
              </span>
              <h2 className="font-title text-xl font-bold tracking-tight text-slate-900">
                Pembagian Wewenang Peran UMKM
              </h2>
            </div>
            <span className="self-start rounded-full bg-blue-50 px-3 py-1 font-label text-xs text-blue-700 tabular-nums sm:self-auto">
              3 Peran • 6 Modul Kontrol
            </span>
          </div>

          {/* Role Matrix Table */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-white">
                  <th scope="col" className="w-2/5 p-5 lg:px-8">
                    <span className="font-label text-sm tracking-wider text-slate-600">
                      Modul &amp; Aksi Sistem
                    </span>
                  </th>
                  {roles.map((role) => {
                    const Icon = role.icon;
                    return (
                      <th
                        key={role.label}
                        scope="col"
                        className={`${headCell} w-1/5 ${
                          role.highlight
                            ? 'border-x border-slate-200 bg-blue-50/30'
                            : 'border-r border-slate-200'
                        }`}
                      >
                        <div className="flex flex-col items-center gap-2 text-center">
                          <span className="flex size-10 items-center justify-center rounded-md border border-slate-200 bg-slate-50 text-blue-600">
                            <Icon className="size-5" aria-hidden="true" />
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 font-label text-xs ${role.badge}`}
                          >
                            {role.label}
                          </span>
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {modules.map((mod) => (
                  <tr key={mod.title}>
                    <td className="p-4 lg:px-8">
                      <span className="block font-title text-sm font-bold text-slate-900">
                        {mod.title}
                      </span>
                      <span className="font-sans text-xs text-slate-600">
                        {mod.description}
                      </span>
                    </td>
                    {mod.cells.map((tone, i) => {
                      const cell = access[tone];
                      const Icon = cell.icon;
                      const role = roles[i]!;
                      return (
                        <td
                          key={role.label}
                          className={`p-4 text-center ${
                            role.highlight
                              ? 'border-x border-slate-200 bg-blue-50/20'
                              : 'border-r border-slate-200'
                          }`}
                        >
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-label text-xs ${cell.className}`}
                          >
                            <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                            {cell.label}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
