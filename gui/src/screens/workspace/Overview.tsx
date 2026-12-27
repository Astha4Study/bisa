import {
  ActivityIcon,
  BotIcon,
  CheckCircle2Icon,
  ClockIcon,
  CpuIcon,
  DatabaseIcon,
  HardDriveIcon,
  PlayIcon,
  ShieldAlertIcon,
  SparklesIcon,
  WalletIcon,
} from 'lucide-react';
import { useState } from 'react';
import warungIllustration from '@/assets/illustration/warung-illustration.png';
import { ButtonPrimary, ButtonSecondary } from '@/components/pixel-button';
import { Badge, Card, CardHeader } from '@/components/ui/card';
import { Textarea } from '@/components/ui/input';
import type { ApiSession } from '@/lib/api';
import { type PeranAktif, roleLabel } from '@/lib/rbac';

interface OverviewProps {
  namaUsaha: string;
  role: PeranAktif;
  session?: ApiSession | null;
}

const metrik = [
  {
    label: 'Total Eksekusi Agen',
    value: '128',
    hint: '+12 minggu ini',
    icon: BotIcon,
  },
  {
    label: 'Pemakaian Token',
    value: '1,24 jt',
    hint: 'kuota 5 jt / bulan',
    icon: CpuIcon,
  },
  {
    label: 'Sumber Data Lokal',
    value: '3',
    hint: 'aktif & terpantau',
    icon: DatabaseIcon,
  },
  {
    label: 'Antrean Approval Gate',
    value: '2',
    hint: 'menunggu PIN Owner',
    icon: ShieldAlertIcon,
  },
];

const tahapAgen = [
  {
    title: 'Orchestrator & Planner Agent',
    desc: 'Memecah tujuan menjadi rencana kerja',
    status: 'Selesai',
    icon: CheckCircle2Icon,
  },
  {
    title: 'Memory & RAG',
    desc: 'Mengambil konteks kebijakan & riwayat',
    status: 'Selesai',
    icon: CheckCircle2Icon,
  },
  {
    title: 'Specialist Agents',
    desc: 'Database Query Tool • Anomaly Pipeline • Messaging API',
    status: 'Berjalan',
    icon: ActivityIcon,
  },
];

const penggunaanHarian = [
  { hari: 'Sen', token: 120, tool: 40 },
  { hari: 'Sel', token: 160, tool: 55 },
  { hari: 'Rab', token: 140, tool: 48 },
  { hari: 'Kam', token: 190, tool: 62 },
  { hari: 'Jum', token: 175, tool: 58 },
  { hari: 'Sab', token: 210, tool: 72 },
  { hari: 'Min', token: 150, tool: 45 },
];

const aktivitasTerbaru = [
  { waktu: '16:15', aktor: 'POS & Audit Agent', aksi: 'Menahan struk #TRX-892', status: 'Ditahan' },
  { waktu: '14:20', aktor: 'Inventory Agent', aksi: 'Draf PO daging sapi +20 kg', status: 'Ditahan' },
  { waktu: '11:05', aktor: 'Kasir: Rina', aksi: 'Input tujuan: cek anomali penjualan', status: 'Disetujui' },
];

export function Overview({ namaUsaha, role, session = null }: OverviewProps) {
  const [tujuan, setTujuan] = useState('');
  const [dijalankan, setDijalankan] = useState<string[]>([]);

  function jalankan(e: React.FormEvent) {
    e.preventDefault();
    const bersih = tujuan.trim();
    if (!bersih) return;
    setDijalankan((daftar) => [bersih, ...daftar]);
    setTujuan('');
  }

  return (
    <div className="flex flex-col gap-5">
      <section className="relative overflow-hidden rounded-lg border bg-card shadow-sm">
        <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
          <div className="relative z-10 flex flex-col justify-center gap-4 p-6 lg:col-span-7 lg:p-7">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="emerald">Data lokal &amp; aman</Badge>
              <Badge tone="blue">Agen aktif</Badge>
              <Badge tone="slate">Peran: {roleLabel(role)}</Badge>
              {session ? (
                <Badge tone="emerald">Terhubung ke backend</Badge>
              ) : null}
            </div>
            <h1 className="break-words font-title text-fluid-page font-semibold tracking-tight text-foreground">
              {namaUsaha}
            </h1>
            <p className="max-w-xl font-sans text-sm text-muted-foreground">
              Workspace agen AI untuk operasional harian UMKM. Semua data lokal
              dibaca lewat Local Data Connector yang diizinkan.
            </p>
            <div className="flex items-center gap-2 font-label text-xs text-muted-foreground">
              <ClockIcon className="size-3.5" />
              Sinkron terakhir 16:30 WIB • LAPTOP-KASIR-01
            </div>
          </div>
          <div className="relative min-h-65 overflow-hidden border-t bg-muted/40 lg:col-span-5 lg:border-t-0 lg:border-l">
            <img
              alt="Ilustrasi pixel art warung BISA: robot agen AI di samping mesin kasir dan rak produk"
              className="absolute inset-0 size-full object-cover object-center [image-rendering:pixelated]"
              height={880}
              src={warungIllustration}
              width={1176}
            />
            <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-sm border bg-card/95 px-2.5 py-1 shadow-sm">
                <span
                  aria-hidden="true"
                  className="size-2 rounded-full bg-blue-600"
                />
                <span className="font-label text-xs tabular-nums text-foreground">
                  POS Agent: 540 tok/jam
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-sm border bg-card/95 px-2.5 py-1 shadow-sm">
                <span
                  aria-hidden="true"
                  className="size-2 rounded-full bg-emerald-500"
                />
                <span className="font-label text-xs tabular-nums text-foreground">
                  99.4% Akurasi
                </span>
              </span>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrik.map((m) => {
          const Icon = m.icon;
          return (
            <Card className="px-4 py-4 sm:px-5" key={m.label}>
              <div className="flex items-start justify-between gap-2">
                <span className="font-label text-xs text-muted-foreground">
                  {m.label}
                </span>
                <Icon className="size-4 shrink-0 text-muted-foreground" />
              </div>
              <p className="font-title text-fluid-metric font-bold text-foreground tabular-nums">
                {m.value}
              </p>
              <span className="font-sans text-xs text-muted-foreground">
                {m.hint}
              </span>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader
            subtitle="Tulis instruksi bahasa alami; agen memilih alat dan menjeda aksi berisiko."
            title="Input Tujuan & Live Monitor"
          />
          <form className="flex flex-col gap-3 px-4 py-4 sm:px-5" onSubmit={jalankan}>
            <label
              className="font-label text-xs text-muted-foreground"
              htmlFor="tujuan-operasional"
            >
              Tujuan Operasional Harian
            </label>
            <Textarea
              id="tujuan-operasional"
              onChange={(e) => setTujuan(e.target.value)}
              placeholder="mis. Audit faktur jatuh tempo minggu ini, atau cek anomali penjualan hari ini"
              value={tujuan}
            />
            <div className="flex flex-wrap items-center gap-2">
              <ButtonPrimary type="submit">
                <PlayIcon className="size-4" />
                Jalankan Agen
              </ButtonPrimary>
              {['Cek anomali penjualan hari ini', 'Audit faktur jatuh tempo'].map(
                (contoh) => (
                  <ButtonSecondary
                    className="text-xs"
                    key={contoh}
                    onClick={() => setTujuan(contoh)}
                    type="button"
                  >
                    {contoh}
                  </ButtonSecondary>
                ),
              )}
            </div>
            {dijalankan.length > 0 ? (
              <p className="font-sans text-xs text-muted-foreground">
                Dijalankan: {dijalankan[0]}
              </p>
            ) : null}
          </form>

          <div className="flex flex-col gap-3 border-t px-4 py-4 sm:px-5">
            {tahapAgen.map((t) => {
              const Icon = t.icon;
              return (
                <div
                  className="flex items-start justify-between gap-3 rounded-md border bg-muted/40 px-3 py-2.5"
                  key={t.title}
                >
                  <div className="flex min-w-0 items-start gap-2.5">
                    <Icon
                      className={
                        t.status === 'Berjalan'
                          ? 'mt-0.5 size-4 text-blue-600 dark:text-blue-400'
                          : 'mt-0.5 size-4 text-emerald-600 dark:text-emerald-400'
                      }
                    />
                    <div className="flex flex-col gap-0.5">
                      <span className="font-title text-sm font-semibold text-foreground">
                        {t.title}
                      </span>
                      <span className="font-sans text-xs text-muted-foreground">
                        {t.desc}
                      </span>
                    </div>
                  </div>
                  <Badge
                    className="shrink-0"
                    tone={t.status === 'Berjalan' ? 'blue' : 'emerald'}
                  >
                    {t.status}
                  </Badge>
                </div>
              );
            })}
          </div>
        </Card>

        <Card>
          <CardHeader
            action={
              <Badge tone="slate">
                <WalletIcon className="size-3" />
                Estimasi Rp 6.400
              </Badge>
            }
            subtitle="Token & tool calling 7 hari terakhir."
            title="Penggunaan Harian"
          />
          <div className="flex h-52 items-end gap-2 px-4 py-4 sm:gap-3 sm:px-5">
            {penggunaanHarian.map((d) => {
              const tinggi = Math.round((d.token / 210) * 130);
              return (
                <div
                  className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5"
                  key={d.hari}
                >
                  <div
                    className="w-full rounded-t-sm bg-blue-600/80 dark:bg-blue-500/80"
                    style={{ height: `${tinggi}px` }}
                  />
                  <span className="font-label text-xs text-muted-foreground">
                    {d.hari}
                  </span>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <Card>
          <CardHeader subtitle="Status BISA Desktop (.exe)." title="Desktop Status" />
          <div className="flex flex-col gap-2 px-4 py-4 font-sans text-sm sm:px-5">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Versi .exe</span>
              <span className="font-label text-xs text-foreground">v0.1.0</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Sumber lokal terbaca</span>
              <span className="font-label text-xs text-foreground">3 / 3</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Sinkron terakhir</span>
              <span className="font-label text-xs text-foreground">
                16:30 WIB
              </span>
            </div>
            <div className="flex items-center gap-2 pt-1">
              <HardDriveIcon className="size-4 text-muted-foreground" />
              <span className="font-label text-xs text-muted-foreground">
                LAPTOP-KASIR-01 • Terhubung
              </span>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader subtitle="Menunggu keputusan PIN Owner." title="Approval Gate" />
          <div className="flex flex-col gap-2 px-4 py-4 sm:px-5">
            <p className="font-sans text-sm text-foreground">
              2 tiket dijeda: anomali diskon & draf PO pemasok.
            </p>
            <Badge tone="amber">Menunggu persetujuan</Badge>
          </div>
        </Card>

        <Card>
          <CardHeader subtitle="Audit trail terbaru." title="Aktivitas Terbaru" />
          <div className="flex flex-col divide-y">
            {aktivitasTerbaru.map((a) => (
              <div
                className="flex items-start justify-between gap-2 px-4 py-2.5 sm:px-5"
                key={a.waktu}
              >
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="font-label text-xs text-muted-foreground">
                    {a.waktu} • {a.aktor}
                  </span>
                  <span className="font-sans text-sm text-foreground">
                    {a.aksi}
                  </span>
                </div>
                <Badge
                  className="shrink-0"
                  tone={a.status === 'Disetujui' ? 'emerald' : 'amber'}
                >
                  {a.status}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <p className="flex items-center gap-1.5 font-label text-xs text-muted-foreground">
        <SparklesIcon className="size-3.5" />
        Prototype UI • Data masih statis; integrasi REST/WebSocket menyusul.
      </p>
    </div>
  );
}
