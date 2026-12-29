import type { LucideIcon } from 'lucide-react';
import {
  CheckCircle2,
  CheckIcon,
  CircleSlash,
  ShieldCheck,
  UserCog,
  UserStar,
} from 'lucide-react';
import { grid } from '@/lib/grid';

const roles: {
  label: string;
  badge: string;
  icon: LucideIcon;
  highlight?: boolean;
}[] = [
  {
    label: 'Owner',
    badge: 'bg-blue-500/10 text-blue-700 dark:text-blue-300',
    icon: UserStar,
    highlight: true,
  },
  {
    label: 'Staff',
    badge: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    icon: UserCog,
  },
];

type AccessTone = 'allowed' | 'primary' | 'optional' | 'denied' | 'limited';

const access: Record<
  AccessTone,
  { icon: LucideIcon; className: string }
> = {
  allowed: {
    icon: CheckCircle2,
    className: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  },
  primary: {
    icon: ShieldCheck,
    className: 'bg-blue-500/10 text-blue-700 dark:text-blue-300',
  },
  optional: {
    icon: CheckIcon,
    className: 'bg-blue-500/10 text-blue-700 dark:text-blue-300',
  },
  denied: {
    icon: CircleSlash,
    className: 'border border-border bg-muted text-muted-foreground',
  },
  limited: {
    icon: CheckIcon,
    className: 'bg-amber-500/10 text-amber-800 dark:text-amber-300',
  },
};

const modules: {
  title: string;
  description: string;
  cells: { tone: AccessTone; label: string }[];
}[] = [
  {
    title: 'Login & Input Tujuan Operasional Harian',
    description: 'Akses masuk dan isi target kerja harian',
    cells: [
      { tone: 'allowed', label: 'Ya' },
      { tone: 'allowed', label: 'Ya' },
    ],
  },
  {
    title: 'Lihat Progres Agen & Hasil Analisis Data',
    description: 'Pantau pekerjaan agen AI dan insight data',
    cells: [
      { tone: 'allowed', label: 'Ya' },
      { tone: 'allowed', label: 'Ya' },
    ],
  },
  {
    title: 'Setujui / Revisi / Tolak di Approval Gate',
    description: 'Ambil keputusan atas aksi agen yang ditahan',
    cells: [
      { tone: 'primary', label: 'Ya (Utama)' },
      { tone: 'denied', label: 'Hanya ajukan' },
    ],
  },
  {
    title: 'Atur Batasan Aturan (Policy Layers)',
    description: 'Tetapkan ambang batas dan wewenang agen',
    cells: [
      { tone: 'allowed', label: 'Ya' },
      { tone: 'denied', label: 'Tidak' },
    ],
  },
  {
    title: 'Lihat Audit Trail & Kuota Usage',
    description: 'Rekam jejak permanen dan pemakaian token',
    cells: [
      { tone: 'allowed', label: 'Ya' },
      { tone: 'limited', label: 'Terbatas (miliknya)' },
    ],
  },
  {
    title: 'Koneksi API, Database Lokal, & Kelola User',
    description: 'Integrasi sistem dan manajemen pengguna',
    cells: [
      { tone: 'optional', label: 'Opsional*' },
      { tone: 'denied', label: 'Tidak' },
    ],
  },
];

const headCell = 'p-4 text-center md:p-5';

export default function RoleMatrixSection() {
  return (
    <section
      className="relative flex flex-col overflow-hidden bg-background pb-16"
      style={grid}
    >
      <div className="mx-auto w-full max-w-6xl px-5 lg:px-6">
        <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
          <div className="flex flex-col justify-between gap-3 border-b border-border bg-muted p-6 sm:flex-row sm:items-center lg:px-8">
            <div className="flex flex-col gap-1">
              <span className="font-label text-sm text-blue-600">
                Matriks Hak Akses (RBAC)
              </span>
              <h2 className="font-title text-xl font-bold tracking-tight text-foreground">
                Pembagian Wewenang Peran UMKM
              </h2>
            </div>
            <span className="self-start rounded-full bg-blue-500/10 px-3 py-1 font-label text-xs tabular-nums text-blue-700 dark:text-blue-300 sm:self-auto">
              2 Peran • 6 Modul Kontrol
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-170 border-collapse text-left">
              <thead>
                <tr className="border-b border-border bg-card">
                  <th className="w-2/5 p-5 lg:px-8" scope="col">
                    <span className="font-label text-sm tracking-wider text-muted-foreground">
                      Fitur / Akses
                    </span>
                  </th>
                  {roles.map((role) => {
                    const Icon = role.icon;
                    return (
                      <th
                        className={`${headCell} w-1/5 ${role.highlight ? 'border-x border-border bg-blue-500/10' : 'border-r border-border'}`}
                        key={role.label}
                        scope="col"
                      >
                        <div className="flex flex-col items-center gap-2 text-center">
                          <span className="flex size-10 items-center justify-center rounded-md border border-border bg-muted text-blue-600">
                            <Icon aria-hidden="true" className="size-5" />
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
              <tbody className="divide-y divide-border">
                {modules.map((mod) => (
                  <tr key={mod.title}>
                    <td className="p-4 lg:px-8">
                      <span className="block font-title text-sm font-bold text-foreground">
                        {mod.title}
                      </span>
                      <span className="font-sans text-xs text-muted-foreground">
                        {mod.description}
                      </span>
                    </td>
                    {mod.cells.map((cell, i) => {
                      const tone = access[cell.tone];
                      const Icon = tone.icon;
                      const role = roles[i]!;
                      return (
                        <td
                          className={`p-4 text-center ${role.highlight ? 'border-x border-border bg-blue-500/5' : 'border-r border-border'}`}
                          key={role.label}
                        >
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-label text-xs ${tone.className}`}
                          >
                            <Icon
                              aria-hidden="true"
                              className="size-3.5 shrink-0"
                            />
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
