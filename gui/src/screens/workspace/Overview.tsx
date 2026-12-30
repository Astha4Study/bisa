import { ClockIcon, HardDriveIcon } from "lucide-react";
import warungIllustration from "@/assets/illustration/warung-illustration.png";
import { Badge, Card, CardHeader } from "@/components/ui/card";
import type { ApiSession } from "@/lib/api";
import type { Screen } from "@/lib/nav";
import { useNamaPerangkat } from "@/lib/perangkat";
import { type PeranAktif, roleLabel } from "@/lib/rbac";
import { DailyUsage } from "./DailyUsage";
import { DatabaseSources } from "./DatabaseSources";
import { SegmentedMetrics } from "./SegmentedMetrics";

interface OverviewProps {
  namaUsaha: string;
  role: PeranAktif;
  session?: ApiSession | null;
  onNavigate?: (screen: Screen) => void;
}

const aktivitasTerbaru = [
  { waktu: "16:15", aktor: "POS & Audit Agent", aksi: "Menahan struk #TRX-892", status: "Ditahan" },
  { waktu: "14:20", aktor: "Inventory Agent", aksi: "Draf PO daging sapi +20 kg", status: "Ditahan" },
  { waktu: "11:05", aktor: "Kasir: Rina", aksi: "Input tujuan: cek anomali penjualan", status: "Disetujui" },
];

export function Overview({ namaUsaha, role, session = null, onNavigate }: OverviewProps) {
  const namaPerangkat = useNamaPerangkat();

  return (
    <div className="flex flex-col gap-5">
      <section className="relative overflow-hidden rounded-lg border bg-card shadow-sm">
        <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
          <div className="relative z-10 flex flex-col justify-center gap-4 p-6 lg:col-span-7 lg:p-7">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="emerald">Data lokal &amp; aman</Badge>
              <Badge tone="blue">Agen aktif</Badge>
              <Badge tone="slate">Peran: {roleLabel(role)}</Badge>
              {session ? <Badge tone="emerald">Terhubung ke backend</Badge> : null}
            </div>
            <h1 className="wrap-break-word font-title text-fluid-page font-semibold tracking-tight text-foreground">{namaUsaha}</h1>
            <p className="max-w-xl font-sans text-sm text-muted-foreground">Workspace agen AI untuk operasional harian UMKM. Semua data lokal dibaca lewat Local Data Connector yang diizinkan.</p>
            <div className="flex items-center gap-2 font-label text-xs text-muted-foreground">
              <ClockIcon className="size-3.5" />
              Sinkron terakhir 16:30 WIB • {namaPerangkat}
            </div>
          </div>
          <div className="relative min-h-65 overflow-hidden border-t bg-muted/40 lg:col-span-5 lg:border-t-0 lg:border-l">
            <img alt="Ilustrasi pixel art warung BISA: robot agen AI di samping mesin kasir dan rak produk" className="absolute inset-0 size-full object-cover object-center [image-rendering:pixelated]" height={880} src={warungIllustration} width={1176} />
            <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-sm border bg-card/95 px-2.5 py-1 shadow-sm">
                <span aria-hidden="true" className="size-2 rounded-full bg-blue-600" />
                <span className="font-label text-xs tabular-nums text-foreground">POS Agent: 540 tok/jam</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-sm border bg-card/95 px-2.5 py-1 shadow-sm">
                <span aria-hidden="true" className="size-2 rounded-full bg-emerald-500" />
                <span className="font-label text-xs tabular-nums text-foreground">99.4% Akurasi</span>
              </span>
            </div>
          </div>
        </div>
      </section>

      <SegmentedMetrics onNavigate={onNavigate} />

      <main className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
        <DailyUsage />
        <DatabaseSources role={role} onNavigate={onNavigate} />
      </main>

      <div className="grid gap-5 md:grid-cols-2">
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
              <span className="font-label text-xs text-foreground">16:30 WIB</span>
            </div>
            <div className="flex items-center gap-2 pt-1">
              <HardDriveIcon className="size-4 text-muted-foreground" />
              <span className="font-label text-xs text-muted-foreground">{namaPerangkat} • Terhubung</span>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader subtitle="Audit trail terbaru." title="Aktivitas Terbaru" />
          <div className="flex flex-col divide-y">
            {aktivitasTerbaru.map((a) => (
              <div className="flex items-start justify-between gap-2 px-4 py-2.5 sm:px-5" key={a.waktu}>
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="font-label text-xs text-muted-foreground">
                    {a.waktu} • {a.aktor}
                  </span>
                  <span className="font-sans text-sm text-foreground">{a.aksi}</span>
                </div>
                <Badge className="shrink-0" tone={a.status === "Disetujui" ? "emerald" : "amber"}>
                  {a.status}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
