import {
  HandIcon,
  LockIcon,
  PercentIcon,
  ReceiptTextIcon,
  ShieldCheckIcon,
} from 'lucide-react';
import { useState } from 'react';
import approvalIllustration from '@/assets/illustration/approval-illustration.png';
import { ButtonDanger, ButtonPrimary, ButtonSecondary } from '@/components/pixel-button';
import { Badge, Card, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { type GateDecision, validateGateDecision } from '@/lib/gate';
import { permissionsFor, type Role } from '@/lib/rbac';

type StatusTiket = 'Menunggu' | 'Disetujui' | 'Revisi' | 'Ditolak';

interface Tiket {
  id: string;
  agent: string;
  waktu: string;
  token: string;
  pemicu: string;
  title: string;
  primary: { label: string; value: string };
  secondary: { label: string; value: string };
  penalaran: string;
  status: StatusTiket;
}

const tiketAwal: Tiket[] = [
  {
    id: 'tkt-892',
    agent: 'POS & Audit Agent',
    waktu: '16:15 WIB',
    token: '890 tok',
    pemicu: 'Pemicu Gate: Diskon Manual > 20%',
    title: 'Anomali diskon manual 85% pada struk #TRX-892',
    primary: { label: 'Dampak Finansial', value: 'Selisih Rp 127.500' },
    secondary: { label: 'Sumber Shift', value: 'Kasir: Rina (Malam)' },
    penalaran:
      'Diskon 85% melampaui ambang 20% per struk. Struk ditahan sebelum diposting ke pembukuan.',
    status: 'Menunggu',
  },
  {
    id: 'tkt-po',
    agent: 'Inventory Agent',
    waktu: '14:20 WIB',
    token: '1.150 tok',
    pemicu: 'Pemicu Gate: Nilai PO > Rp 500.000',
    title: 'Ajukan draf PO restock daging sapi (+20 kg) ke Pemasok',
    primary: { label: 'Estimasi Nilai PO', value: 'Rp 2.400.000' },
    secondary: { label: 'Status Gudang', value: 'Sisa 3 kg (+20 kg)' },
    penalaran:
      'Stok daging sapi di bawah titik pesan ulang. Draf PO 20 kg disusun, menunggu PIN Owner.',
    status: 'Menunggu',
  },
];

const aturanGate = [
  {
    icon: <PercentIcon className="size-4 text-muted-foreground" />,
    title: 'Diskon Kasir',
    desc: 'Diskon > 20% per struk → tahan struk & minta PIN Owner.',
  },
  {
    icon: <ReceiptTextIcon className="size-4 text-muted-foreground" />,
    title: 'Draf PO Pemasok',
    desc: 'Nilai PO > Rp 500.000 → tahan PO sebelum dikirim ke pemasok.',
  },
  {
    icon: <HandIcon className="size-4 text-muted-foreground" />,
    title: 'Broadcast WhatsApp',
    desc: 'Broadcast > 10 kontak → tahan agar tidak terkirim ganda.',
  },
];

function badgeTone(status: StatusTiket) {
  switch (status) {
    case 'Disetujui':
      return 'emerald' as const;
    case 'Ditolak':
      return 'red' as const;
    case 'Revisi':
      return 'amber' as const;
    default:
      return 'slate' as const;
  }
}

export function ApprovalGate({ role }: { role: Role }) {
  const izin = permissionsFor(role);
  const [tiket, setTiket] = useState<Tiket[]>(tiketAwal);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  function putuskan(id: string, keputusan: GateDecision) {
    const hasil = validateGateDecision(role, pin, keputusan);
    if (!hasil.ok) {
      setError(hasil.error);
      return;
    }
    setError('');
    const status: StatusTiket =
      keputusan === 'Setujui'
        ? 'Disetujui'
        : keputusan === 'Tolak'
          ? 'Ditolak'
          : 'Revisi';
    setTiket((daftar) =>
      daftar.map((t) => (t.id === id ? { ...t, status } : t)),
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <div className="flex flex-col justify-between gap-4 border-b bg-muted/40 px-5 py-5 lg:flex-row lg:items-center">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-24 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted/40">
              <img
                alt="Ilustrasi pixel Owner memvalidasi Approval Gate"
                className="pixelated size-full object-contain"
                src={approvalIllustration}
              />
            </div>
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-title text-base font-semibold tracking-tight text-foreground">
                  Gerbang Otorisasi PIN Owner
                </h2>
                <Badge tone="emerald">
                  <LockIcon className="size-3" />
                  Gate Aktif
                </Badge>
              </div>
              <p className="max-w-xl font-sans text-sm text-muted-foreground">
                Agen AI berhenti otomatis di gerbang ini saat aksi menyentuh
                ambang batas finansial atau komunikasi massal.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-3 lg:flex-nowrap">
            <div className="flex flex-col gap-1">
              <label
                className="font-label text-xs text-muted-foreground"
                htmlFor="pin-owner"
              >
                PIN Owner
              </label>
              <Input
                className="h-9 w-40"
                disabled={!izin.canApproveGate}
                id="pin-owner"
                inputMode="numeric"
                maxLength={4}
                onChange={(e) =>
                  setPin(e.target.value.replace(/\D/g, '').slice(0, 4))
                }
                placeholder="4 digit"
                value={pin}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col divide-y">
          {!izin.canApproveGate ? (
            <p className="bg-amber-50 px-5 py-3 font-sans text-sm text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
              Hanya Owner yang dapat mengambil keputusan. Keputusan Staff
              diteruskan ke antrean persetujuan Owner.
            </p>
          ) : null}
          {error ? (
            <p className="bg-red-50 px-5 py-3 font-sans text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </p>
          ) : null}

          {tiket.map((t) => (
            <article className="flex flex-col gap-4 px-5 py-5" key={t.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 font-label text-xs text-muted-foreground">
                  <span>{t.agent}</span>
                  <span>•</span>
                  <span>
                    {t.waktu} • {t.token}
                  </span>
                </div>
                <Badge tone={badgeTone(t.status)}>{t.status}</Badge>
              </div>

              <div className="flex flex-col gap-1">
                <span className="font-label text-xs text-amber-700 dark:text-amber-400">
                  {t.pemicu}
                </span>
                <h3 className="font-title text-base font-semibold tracking-tight text-foreground">
                  {t.title}
                </h3>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-md border bg-muted/40 px-3 py-2">
                  <span className="font-label text-xs text-muted-foreground">
                    {t.primary.label}
                  </span>
                  <p className="font-title text-sm font-semibold text-foreground tabular-nums">
                    {t.primary.value}
                  </p>
                </div>
                <div className="rounded-md border bg-muted/40 px-3 py-2">
                  <span className="font-label text-xs text-muted-foreground">
                    {t.secondary.label}
                  </span>
                  <p className="font-title text-sm font-semibold text-foreground">
                    {t.secondary.value}
                  </p>
                </div>
              </div>

              <div className="rounded-md border bg-muted/40 px-3 py-2">
                <span className="font-label text-xs text-muted-foreground">
                  Jejak Penalaran
                </span>
                <p className="font-mono text-xs text-foreground">
                  {t.penalaran}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <ButtonPrimary
                  disabled={!izin.canApproveGate || t.status !== 'Menunggu'}
                  onClick={() => putuskan(t.id, 'Setujui')}
                >
                  <ShieldCheckIcon className="size-4" />
                  Setujui
                </ButtonPrimary>
                <ButtonSecondary
                  disabled={!izin.canApproveGate || t.status !== 'Menunggu'}
                  onClick={() => putuskan(t.id, 'Revisi')}
                >
                  Revisi
                </ButtonSecondary>
                <ButtonDanger
                  disabled={!izin.canApproveGate || t.status !== 'Menunggu'}
                  onClick={() => putuskan(t.id, 'Tolak')}
                >
                  Tolak
                </ButtonDanger>
              </div>
            </article>
          ))}
        </div>
      </Card>

      <Card>
        <CardHeader
          subtitle="Ambang batas yang memicu Approval Gate untuk seluruh agen."
          title="Gate Otomation"
        />
        <div className="grid gap-3 px-5 py-4 sm:grid-cols-3">
          {aturanGate.map((a) => (
            <div
              className="flex flex-col gap-1 rounded-md border bg-muted/40 px-3 py-3"
              key={a.title}
            >
              <div className="flex items-center gap-2">
                {a.icon}
                <span className="font-title text-sm font-semibold text-foreground">
                  {a.title}
                </span>
              </div>
              <p className="font-sans text-xs text-muted-foreground">
                {a.desc}
              </p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
