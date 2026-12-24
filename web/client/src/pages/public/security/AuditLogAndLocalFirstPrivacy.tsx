import { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Fingerprint,
  KeyRound,
  LockKeyhole,
  Monitor,
  Shield,
  WifiOff,
} from 'lucide-react';
import { Link } from '@/components/link';

const grid = {
  backgroundImage:
    'linear-gradient(#eef1f6 1px, transparent 1px), linear-gradient(90deg, #eef1f6 1px, transparent 1px)',
  backgroundSize: '22px 22px',
};

const guarantees = [
  { icon: KeyRound, text: 'Kunci dekripsi hanya milik Owner' },
  { icon: WifiOff, text: 'Kasir & stok jalan tanpa internet' },
  { icon: Fingerprint, text: 'Hash SHA-256 anti-edit manual' },
];

const vaultStats = [
  { label: 'Database Toko', value: '100% Lokal' },
  { label: 'Upload Cloud', value: '0 KB' },
];

const filters = [
  { id: 'all', label: 'Semua' },
  { id: 'verified', label: 'Disetujui' },
  { id: 'held', label: 'Ditahan' },
] as const;

type FilterId = (typeof filters)[number]['id'];

type LogEntry = {
  status: 'verified' | 'held';
  time: string;
  actor: string;
  actorTone: string;
  hash: string;
  message: string;
  badgeLabel: string;
  badgeTone: string;
  badgeIcon: typeof CheckCircle2;
  rowTone: string;
};

const entries: LogEntry[] = [
  {
    status: 'verified',
    time: '19:42',
    actor: 'Owner',
    actorTone: 'bg-blue-50 text-blue-700',
    hash: '0x9f4a...c81e',
    message: '12/12 pengingat faktur WhatsApp terkirim',
    badgeLabel: 'Terverifikasi',
    badgeTone: 'bg-emerald-50 text-emerald-700',
    badgeIcon: CheckCircle2,
    rowTone: 'bg-slate-50',
  },
  {
    status: 'held',
    time: '16:15',
    actor: 'Kasir',
    actorTone: 'bg-emerald-50 text-emerald-700',
    hash: '0x7b2d...41a0',
    message: 'Anomali diskon 85% (#TRX-892) dikunci otomatis',
    badgeLabel: 'Ditahan',
    badgeTone: 'bg-amber-50 text-amber-800',
    badgeIcon: Shield,
    rowTone: 'bg-amber-50/30',
  },
  {
    status: 'verified',
    time: '08:00',
    actor: 'Sistem',
    actorTone: 'border border-slate-200 bg-white text-slate-600',
    hash: '0x1a9f...e74b',
    message: 'Backup database lokal AES-256 selesai',
    badgeLabel: 'Aman',
    badgeTone: 'bg-emerald-50 text-emerald-700',
    badgeIcon: CheckCircle2,
    rowTone: 'bg-slate-50',
  },
];

const card =
  'flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm';
const pill = 'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-label text-xs';
const labelSm = 'font-label text-xs text-slate-600 tabular-nums';

export default function AuditLogAndLocalFirstPrivacy() {
  const [filter, setFilter] = useState<FilterId>('all');
  const visibleEntries =
    filter === 'all' ? entries : entries.filter((e) => e.status === filter);

  return (
    <section
      id="audit-log"
      style={grid}
      className="relative flex flex-col overflow-hidden bg-white pb-20"
    >
      <div className="mx-auto w-full max-w-6xl px-5 lg:px-6">
        <div className="mb-6 flex flex-col gap-1.5">
          <span className="font-label text-sm text-blue-600">
            Local-First &amp; Audit Log
          </span>
          <h2 className="font-title text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Data Lokal, Jejak Permanen
          </h2>
        </div>

        <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
          {/* Left: Local-First Vault */}
          <div className={`${card} justify-between gap-4 p-5 lg:col-span-5`}>
            <div className="flex flex-col gap-3.5">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`${pill} bg-emerald-50 text-emerald-700`}
                >
                  <LockKeyhole className="size-3.5 shrink-0" aria-hidden="true" />
                  AES-256-GCM
                </span>
                <span className={labelSm}>Offline-Ready</span>
              </div>

              <h3 className="font-title text-lg font-bold text-slate-900">
                Brankas Data Lokal
              </h3>

              <div className="flex flex-col gap-2.5 rounded-md border border-slate-200 bg-slate-50 p-3.5">
                <div className="flex items-center justify-between gap-2 rounded-sm border border-slate-200 bg-white p-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-sm bg-blue-50 text-blue-700">
                      <Monitor className="size-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <span className="block truncate font-title text-sm font-bold text-slate-900">
                        PC Kasir / Owner
                      </span>
                      <span className="block truncate font-label text-xs text-slate-600">
                        C:\BISA\vault.db
                      </span>
                    </div>
                  </div>
                  <span
                    className={`${pill} shrink-0 bg-emerald-50 text-emerald-700`}
                  >
                    <span
                      className="size-1.5 rounded-full bg-emerald-500"
                      aria-hidden="true"
                    />
                    Terkunci
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {vaultStats.map((stat) => (
                    <div
                      key={stat.label}
                      className="flex flex-col gap-0.5 rounded-sm border border-slate-200 bg-white p-2.5"
                    >
                      <span className="font-label text-xs text-slate-600">
                        {stat.label}
                      </span>
                      <span className="font-title text-sm font-bold text-slate-900 tabular-nums">
                        {stat.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <ul className="flex flex-col gap-2 border-t border-slate-200 pt-3">
              {guarantees.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.text} className="flex items-center gap-2">
                    <Icon
                      className="size-4 shrink-0 text-blue-600"
                      aria-hidden="true"
                    />
                    <span className="font-sans text-xs text-slate-900">
                      {item.text}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Right: Immutable Audit Log Console */}
          <div className={`${card} lg:col-span-7`}>
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200 bg-slate-50 px-5 py-3">
              <div className="flex items-center gap-2.5">
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  <span className="size-2.5 rounded-full bg-slate-300" />
                  <span className="size-2.5 rounded-full bg-slate-300" />
                  <span className="size-2.5 rounded-full bg-emerald-500" />
                </div>
                <span className="font-label text-sm text-slate-900 tabular-nums">
                  audit_2026-12-24.log
                </span>
              </div>

              <div
                className="flex items-center gap-1.5"
                role="group"
                aria-label="Filter status audit log"
              >
                {filters.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFilter(item.id)}
                    aria-pressed={filter === item.id}
                    className={`rounded-full px-2.5 py-1 font-label text-xs transition-colors ${
                      filter === item.id
                        ? 'bg-blue-50 text-blue-700'
                        : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-1 flex-col justify-center gap-2.5 p-4">
              {visibleEntries.map((entry) => {
                const BadgeIcon = entry.badgeIcon;
                return (
                  <div
                    key={entry.time}
                    className={`flex flex-col justify-between gap-2 rounded-md border border-slate-200 p-3 sm:flex-row sm:items-center ${entry.rowTone}`}
                  >
                    <div className="flex min-w-0 flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <span className={labelSm}>{entry.time}</span>
                        <span className={`${pill} py-0.5 ${entry.actorTone}`}>
                          {entry.actor}
                        </span>
                        <span className={labelSm}>{entry.hash}</span>
                      </div>
                      <p className="font-sans text-xs text-slate-900">
                        {entry.message}
                      </p>
                    </div>
                    <span
                      className={`${pill} shrink-0 self-start sm:self-center ${entry.badgeTone}`}
                    >
                      <BadgeIcon className="size-3.5 shrink-0" aria-hidden="true" />
                      {entry.badgeLabel}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
              <div className="flex items-center gap-2">
                <span
                  className="size-2 rounded-full bg-emerald-500"
                  aria-hidden="true"
                />
                <span className={labelSm}>
                  148 event • Rantai SHA-256 utuh 100%
                </span>
              </div>
              <Link
                to="/demo"
                className="inline-flex items-center gap-1 font-label text-xs text-blue-600 hover:underline"
              >
                Uji di Demo
                <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
