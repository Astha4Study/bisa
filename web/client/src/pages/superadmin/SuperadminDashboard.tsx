import {
  ActivityIcon,
  ArrowRightIcon,
  CoinsIcon,
  GaugeIcon,
  LogOutIcon,
  NetworkIcon,
  PlusIcon,
  ReceiptTextIcon,
  RefreshCwIcon,
  SaveIcon,
  ShieldUserIcon,
  TagIcon,
  TriangleAlertIcon,
  WalletIcon,
  XIcon,
} from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import SuperadminRoot from '@/assets/illustration/superadmin-root.png';
import {
  ButtonDanger,
  ButtonPrimary,
  ButtonSecondary,
} from '@/components/pixel-button';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { ThemeSwitcher } from '@/components/theme-switcher';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { SelectBasic } from '@/components/ui/select-basic';
import {
  clearSession,
  deleteGatewayProvider,
  getGatewayTelemetry,
  type GatewayLog,
  type GatewayPricing,
  type GatewayProvider,
  type GatewayTelemetry,
  listGatewayLogs,
  listGatewayPricing,
  listGatewayProviders,
  saveGatewayPricing,
  saveGatewayProvider,
  testGatewayProvider,
} from '@/lib/auth';
import { cn } from '@/lib/utils';

type ViewName = 'dashboard' | 'providers' | 'pricing' | 'logs';

type Provider = {
  id: string;
  name: string;
  baseUrl: string;
  apiKey: string;
  models: string[];
  status: 'Aktif' | 'Fallback' | 'Nonaktif';
  ping: string;
};

type PricingRow = {
  model: string;
  provider: string;
  priceIn: number;
  priceOut: number;
  margin: number;
};

type TraceRow = {
  id: string;
  status: string;
  time: string;
  tenant: string;
  model: string;
  endpoint: string;
  usage: string;
  latency: string;
  latencyClass: string;
  statusLabel: string;
  statusClass: string;
  detail: string;
};

const viewMeta: Record<ViewName, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Dashboard & Telemetri Gateway',
    subtitle:
      'Ringkasan usage token, latensi P95/P99, error rate, dan kesehatan endpoint LLM',
  },
  providers: {
    title: 'Provider & Model Gateway',
    subtitle:
      'Kelola Base URL, API Key, daftar model aktif, dan status endpoint LLM',
  },
  pricing: {
    title: 'Tarif per 1M Token',
    subtitle:
      'Atur modal provider (Input/Output) dan margin platform untuk harga jual UMKM',
  },
  logs: {
    title: 'Log Latensi & Error Gateway',
    subtitle:
      'Pantau trace permintaan realtime, latensi per tenant, dan kode error upstream',
  },
};

const providerAwal: Provider[] = [];
const pricingAwal: PricingRow[] = [];
const traceAwal: TraceRow[] = [];
const telemetryAwal: GatewayTelemetry = {
  total_tokens_in: 0,
  total_tokens_out: 0,
  avg_latency_ms: 0,
  p95_latency_ms: 0,
  p99_latency_ms: 0,
  error_rate: 0,
  count_429: 0,
  count_502: 0,
  revenue: 0,
  margin_percent: 0,
  total_requests: 0,
  active_providers: 0,
  total_models: 0,
};

function formatRp(num: number) {
  return `Rp ${Math.round(num).toLocaleString('id-ID')}`;
}

function statusClass(status: Provider['status']) {
  if (status === 'Aktif') {
    return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300';
  }
  if (status === 'Fallback') {
    return 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300';
  }
  return 'bg-muted text-muted-foreground';
}

const cardClass =
  'rounded-lg border border-border bg-card shadow-sm overflow-hidden gap-0 py-0 ring-0';
const headerStrip =
  'border-b border-border bg-muted/40 flex items-center justify-between gap-3';
const thClass =
  'px-5 py-3 font-label text-xs font-medium text-muted-foreground uppercase tracking-wider';

function formatNumber(num: number) {
  return Math.round(num).toLocaleString('id-ID');
}

function formatCompact(num: number) {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return formatNumber(num);
}

function mapProvider(p: GatewayProvider): Provider {
  return {
    id: p.id,
    name: p.name,
    baseUrl: p.base_url,
    apiKey: p.api_key,
    models: p.models ?? [],
    status: p.status,
    ping: p.ping_ms > 0 ? `${p.ping_ms} ms` : 'Belum diuji',
  };
}

function mapPricing(row: GatewayPricing): PricingRow {
  return {
    model: row.model,
    provider: row.provider,
    priceIn: row.price_in,
    priceOut: row.price_out,
    margin: row.margin,
  };
}

function mapLog(row: GatewayLog): TraceRow {
  const waktu = new Date(row.created_at);
  const jam = Number.isNaN(waktu.getTime())
    ? '-'
    : `${waktu.toLocaleTimeString('id-ID', { hour12: false, timeZone: 'Asia/Jakarta' })} WIB`;
  const ok = row.status_code >= 200 && row.status_code < 400;
  const rate = row.status_code === 429;
  const latencyClass = ok
    ? 'text-emerald-700 dark:text-emerald-300'
    : rate
      ? 'text-amber-700 dark:text-amber-300'
      : 'text-red-600 dark:text-red-400';
  const statusClass = latencyClass;
  const label = ok
    ? `${row.status_code} OK`
    : rate
      ? `${row.status_code} Rate Limit`
      : `${row.status_code} Upstream Error`;
  return {
    id: row.id,
    status: String(row.status_code),
    time: jam,
    tenant: row.store_name || 'Tidak diketahui',
    model: row.model,
    endpoint: row.endpoint,
    usage: `${formatNumber(row.usage_in)} / ${formatNumber(row.usage_out)} tok`,
    latency: `${formatNumber(row.latency_ms)} ms`,
    latencyClass,
    statusLabel: label,
    statusClass,
    detail: row.detail || '-',
  };
}

export default function SuperadminDashboard() {
  const [view, setView] = useState<ViewName>('dashboard');
  const [providers, setProviders] = useState<Provider[]>(providerAwal);
  const [pricing, setPricing] = useState<PricingRow[]>(pricingAwal);
  const [logs, setLogs] = useState<TraceRow[]>(traceAwal);
  const [telemetry, setTelemetry] = useState<GatewayTelemetry>(telemetryAwal);
  const [traceFilter, setTraceFilter] = useState('all');
  const [toast, setToast] = useState('');
  const [pesanError, setPesanError] = useState('');
  const [memuat, setMemuat] = useState(true);
  const [ujiId, setUjiId] = useState('');

  async function muatSemua() {
    try {
      setPesanError('');
      const [prov, price, tel, log] = await Promise.all([
        listGatewayProviders(),
        listGatewayPricing(),
        getGatewayTelemetry(),
        listGatewayLogs('all'),
      ]);
      setProviders(prov.map(mapProvider));
      // Lengkapi baris tarif dari model provider yang belum punya tarif.
      const rows = price.map(mapPricing);
      const known = new Set(rows.map((row) => row.model));
      for (const p of prov) {
        for (const model of p.models ?? []) {
          if (known.has(model)) continue;
          known.add(model);
          rows.push({
            model,
            provider: p.name,
            priceIn: 0,
            priceOut: 0,
            margin: 0,
          });
        }
      }
      setPricing(rows);
      setTelemetry(tel);
      setLogs(log.map(mapLog));
    } catch (err) {
      setPesanError(err instanceof Error ? err.message : 'Gagal memuat data gateway.');
    } finally {
      setMemuat(false);
    }
  }

  useEffect(() => {
    void muatSemua();
  }, []);

  const [hapusTarget, setHapusTarget] = useState<Provider | null>(null);
  const [hapusProses, setHapusProses] = useState(false);
  const [formBuka, setFormBuka] = useState(false);
  const [formJudul, setFormJudul] = useState('Tambah Provider Baru');
  const [editId, setEditId] = useState('');
  const [nama, setNama] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [modelList, setModelList] = useState('');
  const [status, setStatus] = useState<Provider['status']>('Aktif');

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  function bukaTambah() {
    setEditId('');
    setNama('');
    setBaseUrl('');
    setApiKey('');
    setModelList('');
    setStatus('Aktif');
    setFormJudul('Tambah Provider Baru');
    setFormBuka(true);
  }

  function bukaEdit(p: Provider) {
    setEditId(p.id);
    setNama(p.name);
    setBaseUrl(p.baseUrl);
    setApiKey('');
    setModelList(p.models.join(', '));
    setStatus(p.status);
    setFormJudul(`Edit Provider: ${p.name}`);
    setFormBuka(true);
  }

  async function simpanProvider(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const modelsArr = modelList
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean);
    try {
      setPesanError('');
      await saveGatewayProvider({
        id: editId || undefined,
        name: nama.trim(),
        base_url: baseUrl.trim(),
        api_key: apiKey.trim(),
        models: modelsArr,
        status,
      });
      setFormBuka(false);
      await muatSemua();
      setToast('Provider tersimpan.');
    } catch (err) {
      setPesanError(err instanceof Error ? err.message : 'Gagal menyimpan provider.');
    }
  }

  async function konfirmasiHapusProvider() {
    if (!hapusTarget) return;
    try {
      setPesanError('');
      setHapusProses(true);
      await deleteGatewayProvider(hapusTarget.id);
      const nama = hapusTarget.name;
      setHapusTarget(null);
      await muatSemua();
      setToast(`Provider ${nama} dihapus.`);
    } catch (err) {
      setPesanError(err instanceof Error ? err.message : 'Gagal menghapus provider.');
      setHapusTarget(null);
    } finally {
      setHapusProses(false);
    }
  }

  async function ujiProvider(id: string) {
    try {
      setPesanError('');
      setUjiId(id);
      const hasil = await testGatewayProvider(id);
      await muatSemua();
      setToast(`Koneksi OK • ${hasil.name} • ${hasil.ping_ms} ms`);
    } catch (err) {
      setPesanError(err instanceof Error ? err.message : 'Uji koneksi provider gagal.');
    } finally {
      setUjiId('');
    }
  }

  async function simpanTarif() {
    if (pricing.length === 0) {
      setPesanError('Belum ada model untuk diatur tarifnya. Tambahkan provider dulu.');
      return;
    }
    try {
      setPesanError('');
      await saveGatewayPricing(
        pricing.map((row) => ({
          model: row.model,
          provider: row.provider,
          price_in: row.priceIn,
          price_out: row.priceOut,
          margin: row.margin,
        })),
      );
      await muatSemua();
      setToast('Tarif tersimpan.');
    } catch (err) {
      setPesanError(err instanceof Error ? err.message : 'Gagal menyimpan tarif.');
    }
  }

  function ubahHarga(
    model: string,
    kolom: 'priceIn' | 'priceOut' | 'margin',
    nilai: number,
  ) {
    setPricing((prev) =>
      prev.map((row) =>
        row.model === model ? { ...row, [kolom]: nilai } : row,
      ),
    );
  }

  function keluar() {
    clearSession();
    window.location.href = '/login';
  }

  const meta = viewMeta[view];
  const traceTampil =
    traceFilter === 'all'
      ? logs
      : logs.filter((row) => {
          if (traceFilter === 'error') {
            const code = Number(row.status);
            return code >= 400 && code !== 429 && code !== 502;
          }
          return row.status === traceFilter;
        });
  const totalTokens = telemetry.total_tokens_in + telemetry.total_tokens_out;
  const marginRata =
    pricing.length > 0
      ? pricing.reduce((sum, row) => sum + row.margin, 0) / pricing.length
      : 0;
  const insiden = logs
    .filter((row) => Number(row.status) >= 400)
    .slice(0, 2);
  const jumlahError = logs.filter((row) => Number(row.status) >= 400).length;
  const sla =
    telemetry.total_requests > 0
      ? `${Math.max(0, 100 - telemetry.error_rate).toFixed(2)}%`
      : '—';
  const gatewayAktif = telemetry.active_providers > 0;

  const navItems: {
    key: ViewName;
    label: string;
    icon: typeof ActivityIcon;
    badge?: string | number;
    badgeClass?: string;
  }[] = [
    {
      key: 'dashboard',
      label: 'Dashboard & Telemetri',
      icon: ActivityIcon,
    },
    {
      key: 'providers',
      label: 'Provider & Model',
      icon: NetworkIcon,
      badge: providers.length,
      badgeClass: 'bg-muted text-muted-foreground',
    },
    {
      key: 'pricing',
      label: 'Tarif 1M Token',
      icon: TagIcon,
    },
    {
      key: 'logs',
      label: 'Log Latensi & Error',
      icon: ReceiptTextIcon,
      badge: jumlahError > 0 ? jumlahError : undefined,
      badgeClass: 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
    },
  ];

  return (
    <div
      className="min-h-screen bg-background text-foreground font-sans antialiased selection:bg-blue-100 selection:text-blue-900 dark:selection:bg-blue-950 dark:selection:text-blue-200"
      style={{
        backgroundImage:
          'linear-gradient(to right, var(--grid-line) 1px, transparent 1px), linear-gradient(to bottom, var(--grid-line) 1px, transparent 1px)',
        backgroundSize: '24px 24px',
      }}
    >
      <div className="min-h-screen flex flex-col lg:flex-row">
        {/* 1. SUPERADMIN LEFT SIDEBAR (240px) */}
        <aside className="w-full lg:w-60 shrink-0 bg-card border-b lg:border-b-0 lg:border-r border-border flex flex-col justify-between p-4 lg:p-5 gap-5">
          <div className="flex flex-col gap-5">
            <div className="flex items-center justify-between lg:flex-col lg:items-start gap-2.5">
              <a
                className="inline-flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-sm"
                href="/"
              >
                <div
                  aria-hidden="true"
                  className="w-8 h-8 rounded-sm bg-blue-600 border-2 border-slate-900 dark:border-blue-300 flex items-center justify-center shadow-sm"
                >
                  <svg
                    fill="none"
                    height="16"
                    viewBox="0 0 16 16"
                    width="16"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <rect fill="#FFFFFF" height="4" width="4" x="2" y="2" />
                    <rect fill="#10B981" height="4" width="4" x="6" y="2" />
                    <rect fill="#FFFFFF" height="4" width="4" x="2" y="6" />
                    <rect fill="#FFFFFF" height="4" width="4" x="6" y="6" />
                    <rect fill="#F59E0B" height="4" width="4" x="10" y="6" />
                    <rect fill="#FFFFFF" height="4" width="4" x="2" y="10" />
                    <rect fill="#FFFFFF" height="4" width="4" x="6" y="10" />
                    <rect fill="#FFFFFF" height="4" width="4" x="10" y="10" />
                  </svg>
                </div>
                <span className="font-title text-xl font-semibold tracking-tight text-foreground">
                  BISA
                </span>
              </a>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-200">
                <ShieldUserIcon aria-hidden="true" className="size-4" />
                <span className="font-label text-xs font-medium">
                  Superadmin • Root
                </span>
              </span>
            </div>

            <nav
              aria-label="Navigasi Superadmin"
              className="flex lg:flex-col items-stretch gap-1.5 overflow-x-auto lg:overflow-visible pb-1 lg:pb-0"
            >
              {navItems.map((item) => {
                const aktif = view === item.key;
                return (
                  <button
                    aria-current={aktif ? 'page' : undefined}
                    className={cn(
                      'inline-flex items-center justify-start gap-2.5 px-3 py-2 rounded-sm text-left shrink-0 lg:w-full transition-colors',
                      aktif
                        ? 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                        : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                    )}
                    key={item.key}
                    onClick={() => setView(item.key)}
                    type="button"
                  >
                    <item.icon aria-hidden="true" className="size-4 shrink-0" />
                    <span
                      className={cn(
                        'font-sans text-[13px] leading-5 whitespace-nowrap',
                        aktif && 'font-medium',
                      )}
                    >
                      {item.label}
                    </span>
                    {item.badge !== undefined ? (
                      <span
                        className={cn(
                          'ml-auto rounded-full px-2 py-0.5 font-label text-xs font-medium tabular-nums',
                          item.badgeClass,
                        )}
                      >
                        {item.badge}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="hidden lg:flex flex-col gap-3 p-3 rounded-md border border-border bg-muted/40">
            <div className="flex items-center gap-2.5">
              <img
                alt="Ilustrasi pixel Gerobak Bakso BISA"
                className="w-12 h-12 shrink-0 object-contain mix-blend-multiply dark:mix-blend-normal [image-rendering:pixelated]"
                src={SuperadminRoot}
              />
              <div className="min-w-0 flex flex-col gap-1">
                <span className="font-label text-xs font-medium text-foreground block tabular-nums">
                  AI Gateway BISA
                </span>
                <div className={cn(
                  'inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded-sm self-start',
                  telemetry.total_requests > 0
                    ? 'bg-emerald-50 dark:bg-emerald-950'
                    : 'bg-muted',
                )}>
                  <span
                    aria-hidden="true"
                    className={cn(
                      'w-1.5 h-1.5 rounded-full shrink-0',
                      telemetry.total_requests > 0
                        ? 'bg-emerald-500'
                        : 'bg-muted-foreground/50',
                    )}
                  />
                  <span className={cn(
                    'font-label text-xs font-medium whitespace-nowrap',
                    telemetry.total_requests > 0
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-muted-foreground',
                  )}>
                    SLA 24 jam {sla}
                  </span>
                </div>
              </div>
            </div>
            <ButtonSecondary
              className="w-full justify-center gap-1.5 px-2.5 py-2 font-label text-xs font-medium"
              onClick={keluar}
            >
              <LogOutIcon aria-hidden="true" className="size-4 shrink-0" />
              <span className="whitespace-nowrap">Keluar Root</span>
            </ButtonSecondary>
          </div>
        </aside>

        {/* 2. MAIN WORKSPACE */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Header Bar */}
          <header className="sticky top-0 z-30 bg-background/95 backdrop-blur border-b border-border px-5 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-col gap-0.5">
              <h1 className="font-title text-xl font-semibold text-foreground">
                {meta.title}
              </h1>
              <span className="font-sans text-[13px] leading-5 text-muted-foreground">
                {meta.subtitle}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <div className={cn(
                'inline-flex items-center gap-2 px-3 py-1.5 rounded-sm',
                gatewayAktif
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                  : 'bg-muted text-muted-foreground',
              )}>
                <span
                  aria-hidden="true"
                  className={cn(
                    'w-2 h-2 rounded-full',
                    gatewayAktif ? 'bg-emerald-500 animate-pulse' : 'bg-muted-foreground/50',
                  )}
                />
                <span className="font-label text-xs font-medium tabular-nums">
                  {gatewayAktif
                    ? `Gateway Aktif • ${telemetry.active_providers} provider`
                    : 'Belum ada provider aktif'}
                </span>
              </div>
              <ThemeSwitcher />
            </div>
          </header>

          {/* Main Content */}
          <main className="flex-1 p-5 lg:p-8 flex flex-col gap-6 max-w-6xl w-full mx-auto">
            {pesanError ? (
              <div className="px-4 py-2.5 rounded-sm border border-red-300 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300 font-label text-xs font-medium" role="alert">
                {pesanError}
              </div>
            ) : null}
            {toast ? (
              <div className="px-4 py-2.5 rounded-sm border border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-label text-xs font-medium" role="status">
                {toast}
              </div>
            ) : null}
            {memuat ? (
              <div className="px-4 py-2.5 rounded-sm border border-border bg-muted/40 text-muted-foreground font-label text-xs font-medium">
                Memuat data gateway...
              </div>
            ) : null}
            {/* VIEW 1: DASHBOARD & TELEMETRY */}
            {view === 'dashboard' ? (
              <div className="flex flex-col gap-6">
                <Card
                  aria-label="Ringkasan metrik AI Gateway"
                  className={cardClass}
                  role="region"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-border">
                    <div className="px-5 py-4 flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-label text-xs font-medium text-muted-foreground">
                          Usage Token (24 Jam)
                        </span>
                        <CoinsIcon
                          aria-hidden="true"
                          className="size-4 text-blue-600 dark:text-blue-400"
                        />
                      </div>
                      <span className="font-title text-xl font-semibold text-foreground tabular-nums">
                        {formatCompact(totalTokens)} token
                      </span>
                      <span className="font-label text-xs font-medium text-emerald-700 dark:text-emerald-300 tabular-nums">
                        {formatCompact(telemetry.total_tokens_in)} In • {formatCompact(telemetry.total_tokens_out)} Out
                      </span>
                    </div>

                    <div className="px-5 py-4 flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-label text-xs font-medium text-muted-foreground">
                          Latensi Rata-rata
                        </span>
                        <GaugeIcon
                          aria-hidden="true"
                          className="size-4 text-emerald-700 dark:text-emerald-300"
                        />
                      </div>
                      <span className="font-title text-xl font-semibold text-foreground tabular-nums">
                        {formatNumber(telemetry.avg_latency_ms)} ms
                      </span>
                      <span className="font-label text-xs font-medium text-muted-foreground tabular-nums">
                        P95: {formatNumber(telemetry.p95_latency_ms)} ms • P99: {formatNumber(telemetry.p99_latency_ms)} ms
                      </span>
                    </div>

                    <div className="px-5 py-4 flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-label text-xs font-medium text-muted-foreground">
                          Error Rate (24 Jam)
                        </span>
                        <TriangleAlertIcon
                          aria-hidden="true"
                          className="size-4 text-amber-600 dark:text-amber-400"
                        />
                      </div>
                      <span className="font-title text-xl font-semibold text-foreground tabular-nums">
                        {telemetry.error_rate.toFixed(2)}%
                      </span>
                      <span className="font-label text-xs font-medium text-amber-700 dark:text-amber-300 tabular-nums">
                        {telemetry.count_429}× 429 Limit • {telemetry.count_502}× 502
                      </span>
                    </div>

                    <div className="px-5 py-4 flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-label text-xs font-medium text-muted-foreground">
                          Pendapatan &amp; Margin
                        </span>
                        <WalletIcon
                          aria-hidden="true"
                          className="size-4 text-blue-600 dark:text-blue-400"
                        />
                      </div>
                      <span className="font-title text-xl font-semibold text-foreground tabular-nums">
                        {formatRp(telemetry.revenue)}
                      </span>
                      <span className="font-label text-xs font-medium text-emerald-700 dark:text-emerald-300 tabular-nums">
                        Margin bersih {telemetry.margin_percent.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                </Card>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <Card
                    aria-label="Ringkasan kesehatan provider"
                    className={cardClass}
                    role="region"
                  >
                    <div className={cn(headerStrip, 'px-5 py-3.5')}>
                      <h2 className="font-title text-base font-semibold text-foreground">
                        Status Provider Aktif
                      </h2>
                      <button
                        className="inline-flex items-center gap-1 font-label text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                        onClick={() => setView('providers')}
                        type="button"
                      >
                        <span>Kelola Provider</span>
                        <ArrowRightIcon
                          aria-hidden="true"
                          className="size-4"
                        />
                      </button>
                    </div>
                    <div className="divide-y divide-border">
                      {providers.length === 0 ? (
                        <div className="px-5 py-4 font-sans text-[13px] text-muted-foreground">
                          Belum ada provider. Tambahkan dari menu Provider &amp; Model.
                        </div>
                      ) : (
                        providers.map((p) => (
                          <div className="px-5 py-3.5 flex items-center justify-between gap-3" key={p.id}>
                            <div className="flex flex-col gap-0.5 min-w-0">
                              <span className="font-label text-xs font-medium text-foreground">
                                {p.name}
                              </span>
                              <span className="font-mono text-xs font-medium text-muted-foreground truncate">
                                {p.models.length} model • {p.baseUrl}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="font-mono text-xs font-medium text-muted-foreground tabular-nums">
                                {p.ping}
                              </span>
                              <span className={cn('font-label text-xs font-medium px-2.5 py-0.5 rounded-full', statusClass(p.status))}>
                                {p.status}
                              </span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </Card>

                  <Card
                    aria-label="Insiden dan error terbaru"
                    className={cardClass}
                    role="region"
                  >
                    <div className={cn(headerStrip, 'px-5 py-3.5')}>
                      <h2 className="font-title text-base font-semibold text-foreground">
                        Insiden &amp; Latensi Terbaru
                      </h2>
                      <button
                        className="inline-flex items-center gap-1 font-label text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                        onClick={() => setView('logs')}
                        type="button"
                      >
                        <span>Lihat Semua Log</span>
                        <ArrowRightIcon
                          aria-hidden="true"
                          className="size-4"
                        />
                      </button>
                    </div>
                    <div className="divide-y divide-border">
                      {insiden.length === 0 ? (
                        <div className="px-5 py-4 font-sans text-[13px] text-muted-foreground">
                          Tidak ada insiden error pada 24 jam terakhir.
                        </div>
                      ) : (
                        insiden.map((row) => (
                          <div className="px-5 py-3.5 flex items-start justify-between gap-3" key={row.id}>
                            <div className="flex flex-col gap-0.5 min-w-0">
                              <span className={cn('font-label text-xs font-medium', row.statusClass)}>
                                {row.statusLabel} • {row.model}
                              </span>
                              <span className="font-sans text-[13px] leading-5 text-muted-foreground">
                                {row.tenant} • {row.detail}
                              </span>
                            </div>
                            <span className={cn('font-mono text-xs font-medium tabular-nums shrink-0', row.latencyClass)}>
                              {row.latency}
                            </span>
                          </div>
                        ))
                      )}
                      <div className="px-5 py-3.5 flex items-center justify-between gap-3 bg-muted/20">
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <span className="font-label text-xs font-medium text-foreground">
                            Tarif Aktif: {pricing.length} Model Terkonfigurasi
                          </span>
                          <span className="font-label text-xs font-medium text-muted-foreground">
                            Margin rata-rata {marginRata.toFixed(0)}% per 1M token
                          </span>
                        </div>
                        <ButtonSecondary
                          className="px-3 py-1.5 font-label text-xs font-medium whitespace-nowrap"
                          onClick={() => setView('pricing')}
                        >
                          Atur Tarif
                        </ButtonSecondary>
                      </div>
                    </div>
                  </Card>
                </div>
              </div>
            ) : null}

            {/* VIEW 2: PROVIDER GATEWAY CRUD */}
            {view === 'providers' ? (
              <div className="flex flex-col gap-6">
                <Card className={cardClass}>
                  <div
                    className={cn(
                      headerStrip,
                      'px-5 lg:px-6 py-4 flex-wrap items-start',
                    )}
                  >
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <h2 className="font-title text-xl font-semibold text-foreground">
                        Provider Gateway (Base URL, API Key &amp; Model List)
                      </h2>
                      <span className="font-sans text-[13px] leading-5 text-muted-foreground">
                        Tambah, ubah, uji koneksi, atau hapus endpoint LLM
                        beserta daftar model aktif.
                      </span>
                    </div>
                    <ButtonPrimary
                      className="gap-2 rounded-sm px-4 py-2 font-label text-xs font-medium whitespace-nowrap"
                      onClick={bukaTambah}
                    >
                      <PlusIcon aria-hidden="true" className="size-4" />
                      <span>Tambah Provider</span>
                    </ButtonPrimary>
                  </div>

                  {/* Inline CRUD Form Drawer */}
                  {formBuka ? (
                    <form
                      className="p-5 lg:p-6 bg-blue-50/40 dark:bg-blue-950/20 border-b border-border flex flex-col gap-4"
                      onSubmit={simpanProvider}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-title text-base font-semibold text-foreground">
                          {formJudul}
                        </span>
                        <ButtonSecondary
                          className="gap-1 rounded-sm px-2.5 py-1 font-label text-xs font-medium"
                          onClick={() => setFormBuka(false)}
                        >
                          <XIcon aria-hidden="true" className="size-4" />
                          <span>Batal</span>
                        </ButtonSecondary>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="flex flex-col gap-1.5">
                          <label
                            className="font-label text-xs font-medium text-foreground"
                            htmlFor="input-provider-name"
                          >
                            Nama Provider
                          </label>
                          <Input
                            className="h-9 rounded-sm bg-card font-sans text-[13px]"
                            id="input-provider-name"
                            onChange={(e) => setNama(e.target.value)}
                            placeholder="cth: OpenAI Production"
                            required
                            type="text"
                            value={nama}
                          />
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <label
                            className="font-label text-xs font-medium text-foreground"
                            htmlFor="input-base-url"
                          >
                            Base URL Endpoint
                          </label>
                          <Input
                            className="h-9 rounded-sm bg-card font-mono text-xs"
                            id="input-base-url"
                            onChange={(e) => setBaseUrl(e.target.value)}
                            placeholder="https://api.openai.com/v1"
                            required
                            type="url"
                            value={baseUrl}
                          />
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <label
                            className="font-label text-xs font-medium text-foreground"
                            htmlFor="input-api-key"
                          >
                            API Key
                          </label>
                          <Input
                            className="h-9 rounded-sm bg-card font-mono text-xs"
                            id="input-api-key"
                            onChange={(e) => setApiKey(e.target.value)}
                            placeholder={editId ? 'Kosongkan untuk mempertahankan API key lama' : 'sk-proj-••••••••••••••••'}
                            required={!editId}
                            type="text"
                            value={apiKey}
                          />
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <label
                            className="font-label text-xs font-medium text-foreground"
                            htmlFor="input-model-list"
                          >
                            Model List (pisahkan koma)
                          </label>
                          <Input
                            className="h-9 rounded-sm bg-card font-mono text-xs"
                            id="input-model-list"
                            onChange={(e) => setModelList(e.target.value)}
                            placeholder="gpt-4o-mini, gpt-4o, o3-mini"
                            required
                            type="text"
                            value={modelList}
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <span className="font-label text-xs font-medium text-foreground">
                            Status:
                          </span>
                          <SelectBasic
                            className="h-8 rounded-sm bg-card"
                            items={[
                              { value: 'Aktif', label: 'Aktif (Primary)' },
                              { value: 'Fallback', label: 'Fallback' },
                              { value: 'Nonaktif', label: 'Nonaktif' },
                            ]}
                            onValueChange={(value) =>
                              setStatus(value as Provider['status'])
                            }
                            value={status}
                          />
                        </div>
                        <ButtonPrimary
                          className="gap-1.5 rounded-sm px-4 py-2 font-label text-xs font-medium"
                          type="submit"
                        >
                          <SaveIcon aria-hidden="true" className="size-4" />
                          <span>Simpan Provider</span>
                        </ButtonPrimary>
                      </div>
                    </form>
                  ) : null}

                  {/* Provider Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[820px]">
                      <thead>
                        <tr className="border-b border-border bg-card">
                          <th className="px-5 py-3" scope="col">
                            <span className={thClass}>
                              Provider &amp; Base URL
                            </span>
                          </th>
                          <th className="px-5 py-3" scope="col">
                            <span className={thClass}>API Key</span>
                          </th>
                          <th className="px-5 py-3" scope="col">
                            <span className={thClass}>Model List</span>
                          </th>
                          <th className="px-5 py-3" scope="col">
                            <span className={thClass}>Status &amp; Ping</span>
                          </th>
                          <th className="px-5 py-3 text-right" scope="col">
                            <span className={thClass}>Aksi CRUD</span>
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {providers.length === 0 ? (
                          <tr>
                            <td className="px-5 py-4 font-sans text-[13px] text-muted-foreground" colSpan={5}>
                              Belum ada provider. Klik Tambah Provider untuk mulai.
                            </td>
                          </tr>
                        ) : null}
                        {providers.map((p) => (
                          <tr
                            className="hover:bg-muted/40 transition-colors"
                            key={p.id}
                          >
                            <td className="px-5 py-3.5 align-top">
                              <div className="flex flex-col gap-0.5">
                                <span className="font-label text-xs font-medium text-foreground">
                                  {p.name}
                                </span>
                                <span className="font-mono text-xs font-medium text-blue-600 dark:text-blue-400 break-all">
                                  {p.baseUrl}
                                </span>
                              </div>
                            </td>
                            <td className="px-5 py-3.5 align-top">
                              <div className="flex flex-col gap-0.5">
                                <span
                                  className="font-mono text-xs font-medium text-muted-foreground"
                                  title="API key disamarkan, isi ulang saat edit untuk mengganti"
                                >
                                  {p.apiKey || '-'}
                                </span>
                                <span className="font-label text-xs font-medium text-muted-foreground">
                                  Disamarkan
                                </span>
                              </div>
                            </td>
                            <td className="px-5 py-3.5 align-top">
                              <div className="flex flex-wrap gap-1.5">
                                {p.models.map((m) => (
                                  <span
                                    className="inline-block px-2 py-0.5 rounded-sm bg-muted/60 border border-border font-mono text-xs font-medium text-foreground"
                                    key={m}
                                  >
                                    {m}
                                  </span>
                                ))}
                              </div>
                            </td>
                            <td className="px-5 py-3.5 align-top">
                              <div className="flex flex-col items-start gap-1">
                                <span
                                  className={cn(
                                    'font-label text-xs font-medium px-2.5 py-0.5 rounded-full',
                                    statusClass(p.status),
                                  )}
                                >
                                  {p.status}
                                </span>
                                <span className="font-mono text-xs font-medium text-muted-foreground tabular-nums">
                                  Ping: {p.ping}
                                </span>
                              </div>
                            </td>
                            <td className="px-5 py-3.5 align-top text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <ButtonSecondary
                                  className="px-2.5 py-1 font-label text-xs font-medium"
                                  onClick={() => bukaEdit(p)}
                                >
                                  Edit
                                </ButtonSecondary>
                                <ButtonSecondary
                                  className="px-2.5 py-1 font-label text-xs font-medium"
                                  disabled={ujiId === p.id}
                                  onClick={() => void ujiProvider(p.id)}
                                >
                                  {ujiId === p.id ? 'Menguji...' : 'Uji'}
                                </ButtonSecondary>
                                <button
                                  className="px-2.5 py-1 rounded-sm bg-card border-2 border-red-900 dark:border-red-300 hover:bg-red-50 dark:hover:bg-red-950 font-label text-xs font-medium text-red-600 dark:text-red-300 transition-colors"
                                  onClick={() => setHapusTarget(p)}
                                  type="button"
                                >
                                  Hapus
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>
              </div>
            ) : null}

            {/* VIEW 3: PRICING PER 1M TOKEN */}
            {view === 'pricing' ? (
              <div className="flex flex-col gap-6">
                <Card className={cardClass}>
                  <div
                    className={cn(
                      headerStrip,
                      'px-5 lg:px-6 py-4 flex-wrap items-start',
                    )}
                  >
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <h2 className="font-title text-xl font-semibold text-foreground">
                        Pengaturan Harga per 1M Token (Input &amp; Output)
                      </h2>
                      <span className="font-sans text-[13px] leading-5 text-muted-foreground">
                        Atur modal provider dan margin platform untuk menghitung
                        harga jual otomatis ke UMKM.
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <ButtonSecondary
                        className="gap-1.5 rounded-sm px-3 py-2 font-label text-xs font-medium whitespace-nowrap"
                        onClick={() => void muatSemua()}
                      >
                        <RefreshCwIcon aria-hidden="true" className="size-4" />
                        <span>Muat Ulang</span>
                      </ButtonSecondary>
                      <ButtonPrimary
                        className="gap-2 rounded-sm px-4 py-2 font-label text-xs font-medium whitespace-nowrap"
                        disabled={pricing.length === 0}
                        onClick={() => void simpanTarif()}
                      >
                        <TagIcon aria-hidden="true" className="size-4" />
                        <span>Simpan Semua Tarif</span>
                      </ButtonPrimary>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[820px]">
                      <thead>
                        <tr className="border-b border-border bg-card">
                          <th className="px-5 py-3" scope="col">
                            <span className={thClass}>Model AI</span>
                          </th>
                          <th className="px-5 py-3" scope="col">
                            <span className={thClass}>
                              Input / 1M Token (Rp)
                            </span>
                          </th>
                          <th className="px-5 py-3" scope="col">
                            <span className={thClass}>
                              Output / 1M Token (Rp)
                            </span>
                          </th>
                          <th className="px-5 py-3" scope="col">
                            <span className={thClass}>Margin (%)</span>
                          </th>
                          <th className="px-5 py-3 text-right" scope="col">
                            <span className={thClass}>
                              Harga Jual / 1M (In / Out)
                            </span>
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {pricing.length === 0 ? (
                          <tr>
                            <td className="px-5 py-4 font-sans text-[13px] text-muted-foreground" colSpan={5}>
                              Belum ada model. Tambahkan provider beserta daftar model di menu Provider &amp; Model.
                            </td>
                          </tr>
                        ) : null}
                        {pricing.map((row) => {
                          const sellIn = row.priceIn * (1 + row.margin / 100);
                          const sellOut = row.priceOut * (1 + row.margin / 100);
                          return (
                            <tr
                              className="hover:bg-muted/40 transition-colors"
                              key={row.model}
                            >
                              <td className="px-5 py-3.5">
                                <div className="flex flex-col gap-0.5">
                                  <span className="font-mono text-xs font-medium text-foreground">
                                    {row.model}
                                  </span>
                                  <span className="font-label text-xs font-medium text-muted-foreground">
                                    {row.provider}
                                  </span>
                                </div>
                              </td>
                              <td className="px-5 py-3.5">
                                <Input
                                  className="h-8 w-32 rounded-sm bg-card font-mono text-xs tabular-nums"
                                  min={0}
                                  onChange={(e) =>
                                    ubahHarga(
                                      row.model,
                                      'priceIn',
                                      Number(e.target.value || 0),
                                    )
                                  }
                                  step={100}
                                  type="number"
                                  value={row.priceIn}
                                />
                              </td>
                              <td className="px-5 py-3.5">
                                <Input
                                  className="h-8 w-32 rounded-sm bg-card font-mono text-xs tabular-nums"
                                  min={0}
                                  onChange={(e) =>
                                    ubahHarga(
                                      row.model,
                                      'priceOut',
                                      Number(e.target.value || 0),
                                    )
                                  }
                                  step={100}
                                  type="number"
                                  value={row.priceOut}
                                />
                              </td>
                              <td className="px-5 py-3.5">
                                <Input
                                  className="h-8 w-20 rounded-sm bg-card font-mono text-xs tabular-nums"
                                  max={200}
                                  min={0}
                                  onChange={(e) =>
                                    ubahHarga(
                                      row.model,
                                      'margin',
                                      Number(e.target.value || 0),
                                    )
                                  }
                                  step={1}
                                  type="number"
                                  value={row.margin}
                                />
                              </td>
                              <td className="px-5 py-3.5 text-right">
                                <span className="font-mono text-xs font-medium text-emerald-700 dark:text-emerald-300 tabular-nums">
                                  {formatRp(sellIn)} / {formatRp(sellOut)}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </Card>
              </div>
            ) : null}

            {/* VIEW 4: LOG LATENSI & ERROR */}
            {view === 'logs' ? (
              <div className="flex flex-col gap-6">
                <Card className={cardClass}>
                  <div
                    className={cn(
                      headerStrip,
                      'px-5 lg:px-6 py-4 flex-wrap items-start',
                    )}
                  >
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="font-title text-xl font-semibold text-foreground">
                        Log Permintaan, Latensi &amp; Error Gateway
                      </h2>
                      <span className="font-label text-xs font-medium px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 tabular-nums">
                        {logs.length} log • 30 hari
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <label
                        className="font-label text-xs font-medium text-muted-foreground whitespace-nowrap"
                        htmlFor="trace-status-filter"
                      >
                        Filter Status:
                      </label>
                      <SelectBasic
                        className="h-8 rounded-sm bg-card"
                        items={[
                          { value: 'all', label: `Semua Status (${logs.length})` },
                          { value: '200', label: `200 OK (${logs.filter((r) => r.status === '200').length})` },
                          { value: '429', label: `429 Rate Limit (${logs.filter((r) => r.status === '429').length})` },
                          { value: '502', label: `502 Upstream Error (${logs.filter((r) => r.status === '502').length})` },
                          { value: 'error', label: `Error lainnya (${logs.filter((r) => { const c = Number(r.status); return c >= 400 && c !== 429 && c !== 502; }).length})` },
                        ]}
                        onValueChange={setTraceFilter}
                        value={traceFilter}
                      />
                      <ButtonSecondary
                        className="gap-1.5 rounded-sm px-3 py-1.5 font-label text-xs font-medium whitespace-nowrap"
                        onClick={() => void muatSemua()}
                      >
                        <RefreshCwIcon aria-hidden="true" className="size-4" />
                        <span>Muat Ulang</span>
                      </ButtonSecondary>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[820px]">
                      <thead>
                        <tr className="border-b border-border bg-card">
                          <th className="px-5 py-3" scope="col">
                            <span className={thClass}>
                              Waktu &amp; Tenant
                            </span>
                          </th>
                          <th className="px-5 py-3" scope="col">
                            <span className={thClass}>
                              Model &amp; Endpoint
                            </span>
                          </th>
                          <th className="px-5 py-3" scope="col">
                            <span className={thClass}>Usage (In / Out)</span>
                          </th>
                          <th className="px-5 py-3" scope="col">
                            <span className={thClass}>Latensi</span>
                          </th>
                          <th className="px-5 py-3" scope="col">
                            <span className={thClass}>
                              Status &amp; Detail Error
                            </span>
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {traceTampil.length === 0 ? (
                          <tr>
                            <td className="px-5 py-4 font-sans text-[13px] text-muted-foreground" colSpan={5}>
                              Belum ada log permintaan untuk filter ini.
                            </td>
                          </tr>
                        ) : null}
                        {traceTampil.map((row) => (
                          <tr
                            className="hover:bg-muted/40 transition-colors"
                            key={row.id}
                          >
                            <td className="px-5 py-3.5 align-top">
                              <div className="flex flex-col gap-0.5">
                                <span className="font-label text-xs font-medium text-foreground tabular-nums">
                                  {row.time}
                                </span>
                                <span className="font-label text-xs font-medium text-muted-foreground">
                                  {row.tenant}
                                </span>
                              </div>
                            </td>
                            <td className="px-5 py-3.5 align-top">
                              <div className="flex flex-col gap-0.5">
                                <span className="font-mono text-xs font-medium text-foreground">
                                  {row.model}
                                </span>
                                <span className="font-mono text-xs font-medium text-muted-foreground">
                                  {row.endpoint}
                                </span>
                              </div>
                            </td>
                            <td className="px-5 py-3.5 align-top">
                              <span className="font-mono text-xs font-medium text-foreground tabular-nums">
                                {row.usage}
                              </span>
                            </td>
                            <td className="px-5 py-3.5 align-top">
                              <span
                                className={cn(
                                  'font-mono text-xs font-medium tabular-nums',
                                  row.latencyClass,
                                )}
                              >
                                {row.latency}
                              </span>
                            </td>
                            <td className="px-5 py-3.5 align-top">
                              <div className="flex flex-col gap-0.5">
                                <span
                                  className={cn(
                                    'font-label text-xs font-medium',
                                    row.statusClass,
                                  )}
                                >
                                  {row.statusLabel}
                                </span>
                                <span className="font-sans text-[13px] leading-5 text-muted-foreground">
                                  {row.detail}
                                </span>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>
              </div>
            ) : null}
          </main>
        </div>
      </div>
      <AlertDialog
        onOpenChange={(open) => {
          if (!open && !hapusProses) setHapusTarget(null);
        }}
        open={hapusTarget !== null}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus provider?</AlertDialogTitle>
            <AlertDialogDescription>
              Provider <span className="font-semibold text-foreground">{hapusTarget?.name}</span>{' '}
              akan dihapus permanen. Model yang memakai provider ini tidak lagi bisa dipanggil.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <ButtonSecondary
              disabled={hapusProses}
              onClick={() => setHapusTarget(null)}
              type="button"
            >
              Batal
            </ButtonSecondary>
            <ButtonDanger
              disabled={hapusProses}
              onClick={() => void konfirmasiHapusProvider()}
              type="button"
            >
              {hapusProses ? 'Menghapus...' : 'Ya, Hapus'}
            </ButtonDanger>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
