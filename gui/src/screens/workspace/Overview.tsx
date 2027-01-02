import { type CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import { ShieldCheckIcon } from "lucide-react";
import warungIllustration from "@/assets/illustration/warung-illustration.png";
import { ButtonPrimary } from "@/components/pixel-button";
import { Card, CardHeader } from "@/components/ui/card";
import { overviewRequest, type ApiSession, type OverviewData, type OverviewRange } from "@/lib/api";
import type { Screen } from "@/lib/nav";
import { formatJumlah, formatRupiah, formatToken } from "@/lib/overview-format";
import { type PeranAktif } from "@/lib/rbac";
import { DailyUsage } from "./DailyUsage";
import { DesktopStatus } from "./DesktopStatus";
import { RecentSyncActivity } from "./RecentSyncActivity";
import { SegmentedMetrics } from "./SegmentedMetrics";

interface OverviewProps {
  namaUsaha: string;
  role: PeranAktif;
  session?: ApiSession | null;
  onNavigate?: (screen: Screen) => void;
}

function pesanGalat(error: unknown): string {
  return error instanceof Error && error.message ? error.message : "Gagal memuat data overview.";
}

function Skeleton({ className, style }: { className: string; style?: CSSProperties }) {
  return <div className={`animate-pulse rounded-sm bg-muted ${className}`} style={style} />;
}

const chartBars = [
  { day: "sen", ai: 45, local: 29 },
  { day: "sel", ai: 54, local: 34 },
  { day: "rab", ai: 63, local: 40 },
  { day: "kam", ai: 51, local: 32 },
  { day: "jum", ai: 71, local: 48 },
  { day: "sab", ai: 75, local: 51 },
  { day: "min", ai: 65, local: 42 },
];

function OverviewSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <section className="relative overflow-hidden rounded-lg border bg-card shadow-sm">
        <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
          <div className="relative z-10 flex flex-col justify-center gap-4 p-6 lg:col-span-7 lg:p-7">
            <div className="flex flex-wrap items-center gap-2.5">
              <Skeleton className="h-6 w-28 rounded-full" />
              <Skeleton className="h-6 w-20 rounded-full" />
              <Skeleton className="h-6 w-32 rounded-full" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Skeleton className="h-7 w-3/4" />
              <Skeleton className="h-3.5 w-full max-w-xl" />
              <Skeleton className="h-3.5 w-4/5 max-w-xl" />
            </div>
            <div className="flex items-center rounded-sm border bg-muted/40 px-3 py-2">
              <div className="flex h-4 flex-wrap items-center gap-x-3 gap-y-1.5">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-3 w-14" />
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-3 w-24" />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Skeleton className="h-9 w-44 rounded" />
            </div>
          </div>
          <div className="relative min-h-65 overflow-hidden border-t bg-muted/40 lg:col-span-5 lg:border-t-0 lg:border-l">
            <Skeleton className="absolute inset-0 rounded-none" />
            <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-center gap-2">
              <Skeleton className="h-7 w-44" />
              <Skeleton className="h-7 w-36" />
            </div>
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-lg border bg-card shadow-sm">
        <div className="grid grid-cols-1 divide-y sm:grid-cols-2 sm:divide-x sm:divide-y-0 xl:grid-cols-4">
          {["panggilan", "biaya", "data-lokal", "keberhasilan"].map((key) => (
            <div className="flex flex-col justify-between gap-2 p-4" key={key}>
              <div className="flex items-center justify-between gap-2">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
              <div className="flex items-end justify-between gap-2">
                <Skeleton className="h-5 w-28" />
                <Skeleton className="size-4 shrink-0" />
              </div>
              <Skeleton className="h-3 w-36" />
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-12">
        <section className="flex h-full flex-col justify-between gap-5 rounded-lg border bg-card p-5 shadow-sm lg:col-span-7 lg:p-6">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-3">
              <Skeleton className="h-5 w-72 max-w-full" />
              <Skeleton className="size-8 shrink-0 rounded-sm border" />
            </div>
            <Skeleton className="h-3.5 w-80 max-w-full" />
          </div>
          <div className="flex h-56 w-full items-end gap-3">
            {chartBars.map((bar) => (
              <div className="flex h-full flex-1 flex-col justify-end gap-2" key={bar.day}>
                <div className="flex flex-1 items-end justify-center gap-1">
                  <Skeleton className="w-1/3 rounded-t-sm" style={{ height: `${bar.ai}%` }} />
                  <Skeleton className="w-1/3 rounded-t-sm" style={{ height: `${bar.local}%` }} />
                </div>
                <Skeleton className="mx-auto h-3 w-6" />
              </div>
            ))}
          </div>
          <div className="border-t pt-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {["pos", "sales", "inventory", "planner"].map((key) => (
                <div className="flex flex-col gap-1 rounded-sm border bg-muted/40 p-2.5" key={key}>
                  <Skeleton className="h-3 w-16" />
                  <Skeleton className="h-4 w-20" />
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="flex h-full flex-col gap-4 rounded-lg border bg-card p-5 shadow-sm lg:col-span-5 lg:p-6">
          <div className="flex items-center justify-between gap-2">
            <Skeleton className="h-5 w-44" />
            <Skeleton className="h-5 w-20 rounded-full" />
          </div>
          <div className="grid grid-cols-2 divide-x rounded-lg border sm:grid-cols-[1fr_1fr_1.4fr]">
            {["sumber", "baris", "sinkron"].map((key, i) => (
              <div className={`flex min-w-0 flex-col gap-1 px-3 py-2.5 ${i === 2 ? "col-span-2 border-t sm:col-span-1 sm:border-t-0" : ""}`} key={key}>
                <Skeleton className="h-3 w-20" />
                <Skeleton className={`${i === 2 ? "h-4 w-28" : "h-5 w-16"}`} />
              </div>
            ))}
          </div>
          <div className="flex w-full flex-col">
            <div className="relative z-10 -mb-px flex items-end gap-1 overflow-x-auto">
              <span className="flex h-8 shrink-0 items-center gap-1.5 rounded-t-lg border border-b-0 bg-muted px-3">
                <Skeleton className="h-3 w-20" />
              </span>
              <span className="flex h-8 shrink-0 items-center rounded-t-lg border border-b-0 px-3">
                <Skeleton className="h-3 w-16" />
              </span>
            </div>
            <div className="rounded-lg rounded-tl-none border bg-muted p-1">
              <div className="rounded-md border bg-card">
                <ul className="max-h-40 divide-y overflow-y-auto">
                  {["berkas-a", "berkas-b", "berkas-c"].map((key) => (
                    <li className="flex min-w-0 items-center gap-2.5 px-3 py-2" key={key}>
                      <Skeleton className="size-4 shrink-0" />
                      <Skeleton className="h-3 w-40 max-w-full" />
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t pt-4">
            <Skeleton className="h-3 w-44" />
            <Skeleton className="h-3 w-36" />
          </div>
        </section>
      </div>

      <section className="overflow-hidden rounded-lg border bg-card shadow-sm">
        <div className="flex flex-col gap-3 border-b px-5 py-4 lg:px-6">
          <div className="flex items-center justify-between gap-3">
            <Skeleton className="h-5 w-56 max-w-full" />
            <Skeleton className="h-3 w-28 shrink-0" />
          </div>
          <Skeleton className="h-3.5 w-120 max-w-full" />
        </div>
        <ul className="divide-y md:hidden">
          {["row-1", "row-2", "row-3", "row-4", "row-5"].map((key) => (
            <li className="flex flex-col gap-1.5 px-5 py-3" key={key}>
              <div className="flex items-start justify-between gap-3">
                <Skeleton className="h-3.5 w-36" />
                <Skeleton className="h-5 w-24 shrink-0 rounded-full" />
              </div>
              <Skeleton className="h-3 w-full max-w-64" />
              <Skeleton className="h-3 w-24" />
            </li>
          ))}
        </ul>
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-190 border-collapse">
            <thead>
              <tr className="border-b">
                <th className="px-5 py-3">
                  <Skeleton className="h-3 w-20" />
                </th>
                <th className="px-5 py-3">
                  <Skeleton className="h-3 w-16" />
                </th>
                <th className="px-5 py-3">
                  <Skeleton className="h-3 w-14" />
                </th>
                <th className="px-5 py-3">
                  <Skeleton className="ml-auto h-3 w-14" />
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {["row-1", "row-2", "row-3", "row-4", "row-5", "row-6", "row-7", "row-8", "row-9", "row-10"].map((key) => (
                <tr key={key}>
                  <td className="px-5 py-3.5">
                    <Skeleton className="h-3.5 w-44" />
                  </td>
                  <td className="px-5 py-3.5">
                    <Skeleton className="h-3.5 w-64 max-w-full" />
                  </td>
                  <td className="px-5 py-3.5">
                    <Skeleton className="h-5 w-24 rounded-full" />
                  </td>
                  <td className="px-5 py-3.5">
                    <Skeleton className="ml-auto h-3 w-20" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export function Overview({ namaUsaha, role, session = null, onNavigate }: OverviewProps) {
  const bolehAkses = role === "owner" && session !== null;

  const [range, setRange] = useState<OverviewRange>("7d");
  const [dataByRange, setDataByRange] = useState<Partial<Record<OverviewRange, OverviewData>>>({});
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState("");
  const [percobaan, setPercobaan] = useState(0);
  const cacheRef = useRef<Partial<Record<OverviewRange, OverviewData>>>({});
  const percobaanRef = useRef(0);
  const data = dataByRange[range] ?? null;

  useEffect(() => {
    if (!bolehAkses) return;
    let aktif = true;
    const paksa = percobaan !== percobaanRef.current;
    percobaanRef.current = percobaan;
    const tersimpan = cacheRef.current[range];
    if (tersimpan && !paksa) {
      setMemuat(false);
      setGalat("");
      return;
    }
    if (!tersimpan) setMemuat(true);
    setGalat("");

    const simpan = (kunci: OverviewRange, hasil: OverviewData) => {
      cacheRef.current = { ...cacheRef.current, [kunci]: hasil };
      setDataByRange(cacheRef.current);
    };

    void overviewRequest(range)
      .then((hasil) => {
        if (!aktif) return;
        simpan(range, hasil);
        setMemuat(false);
        const lain: OverviewRange = range === "7d" ? "month" : "7d";
        if (!cacheRef.current[lain]) {
          void overviewRequest(lain)
            .then((hasilLain) => {
              simpan(lain, hasilLain);
            })
            .catch(() => {});
        }
      })
      .catch((error: unknown) => {
        if (!aktif) return;
        setGalat(pesanGalat(error));
        setMemuat(false);
      });

    return () => {
      aktif = false;
    };
  }, [bolehAkses, range, percobaan]);

  useEffect(() => {
    if (!bolehAkses) return;
    const segarkan = () => {
      if (document.visibilityState === "visible") {
        setPercobaan((nilai) => nilai + 1);
      }
    };
    const interval = window.setInterval(segarkan, 60_000);
    window.addEventListener("focus", segarkan);
    document.addEventListener("visibilitychange", segarkan);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", segarkan);
      document.removeEventListener("visibilitychange", segarkan);
    };
  }, [bolehAkses]);

  const coba = useCallback(() => {
    setPercobaan((nilai) => nilai + 1);
  }, []);

  if (role !== "owner" || !session) {
    return (
      <Card>
        <CardHeader subtitle="Pemakaian AI dan biaya workspace hanya tersedia untuk Owner/Admin." title="Overview & Usage tidak tersedia" />
        <div className="px-4 pb-5 font-sans text-sm text-muted-foreground sm:px-5">{session ? "Peran Anda tidak memiliki akses ke data penggunaan seluruh workspace." : "Masuk ke backend untuk melihat pemakaian dan biaya AI workspace."}</div>
      </Card>
    );
  }

  const memuatAwal = memuat && !data;
  const ringkasan = data?.summary;
  const rangeLabel = range === "month" ? "Januari–Desember" : "7 hari terakhir";

  if (memuatAwal) {
    return (
      <div aria-busy="true" role="status">
        <span className="sr-only">Memuat data overview...</span>
        <OverviewSkeleton />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <section className="relative overflow-hidden rounded-lg border bg-card shadow-sm">
        <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
          <div className="relative z-10 flex flex-col justify-center gap-4 p-6 lg:col-span-7 lg:p-7">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                <span className="font-label text-xs">Data lokal &amp; aman</span>
              </span>
              {data ? <span className="rounded-full bg-blue-50 px-2.5 py-1 font-label text-xs text-blue-700 dark:bg-blue-950 dark:text-blue-300">Data nyata</span> : null}
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 font-label text-xs text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">Terhubung ke backend</span>
            </div>

            <div className="flex flex-col gap-1.5">
              <h1 className="text-balance font-title text-lg font-extrabold tracking-tight text-foreground lg:text-xl">Pemantauan Agen &amp; Biaya AI {namaUsaha}</h1>
              <p className="max-w-xl text-pretty font-sans text-sm leading-relaxed text-muted-foreground">Pantau panggilan AI, estimasi biaya token, dan sinkronisasi data lokal workspace dalam satu ringkasan.</p>
            </div>

            {ringkasan ? (
              <dl className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-sm border bg-muted/40 px-3 py-2 font-label text-xs tabular-nums">
                <dt className="text-muted-foreground">{rangeLabel}</dt>
                <dd className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                  <span className="text-foreground">{formatJumlah(ringkasan.requests)} panggilan</span>
                  <span aria-hidden="true" className="text-muted-foreground">
                    •
                  </span>
                  <span className="text-foreground">{formatToken(ringkasan.tokens_total)}</span>
                  <span aria-hidden="true" className="text-muted-foreground">
                    •
                  </span>
                  <span className="text-foreground">{formatRupiah(ringkasan.cost_idr)}</span>
                  <span aria-hidden="true" className="text-muted-foreground">
                    •
                  </span>
                  <span className="text-muted-foreground">
                    ~
                    {ringkasan.avg_requests_per_day.toLocaleString("id-ID", {
                      maximumFractionDigits: 1,
                    })}{" "}
                    panggilan/hari
                  </span>
                </dd>
              </dl>
            ) : null}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <ButtonPrimary className="gap-2" onClick={() => onNavigate?.("approval-gate")}>
                <ShieldCheckIcon aria-hidden="true" className="size-4" />
                <span className="whitespace-nowrap">Buka Approval Gate</span>
              </ButtonPrimary>
            </div>
          </div>

          <div className="relative min-h-65 overflow-hidden border-t bg-muted/40 lg:col-span-5 lg:border-t-0 lg:border-l">
            <img alt="Ilustrasi pixel art warung BISA: robot agen AI di samping mesin kasir dan rak produk" className="absolute inset-0 size-full object-cover object-center [image-rendering:pixelated]" height={880} src={warungIllustration} width={1176} />
            {data ? (
              <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-sm border bg-card/95 px-2.5 py-1 shadow-sm">
                  <span aria-hidden="true" className="size-2 rounded-full bg-blue-600" />
                  <span className="font-label text-xs tabular-nums text-foreground">{formatToken(data.summary.tokens_total)} terpakai</span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-sm border bg-card/95 px-2.5 py-1 shadow-sm">
                  <span aria-hidden="true" className="size-2 rounded-full bg-emerald-500" />
                  <span className="font-label text-xs tabular-nums text-foreground">{formatJumlah(data.summary.requests)} panggilan AI</span>
                </span>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {galat && !data ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 font-sans text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300" role="alert">
          <span>{galat}</span>
          <button className="rounded border border-red-300 bg-background px-3 py-1 font-label text-xs text-red-700 hover:bg-red-100 dark:border-red-800 dark:text-red-200 dark:hover:bg-red-950" onClick={coba} type="button">
            Coba lagi
          </button>
        </div>
      ) : null}

      {galat && data ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 font-sans text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200" role="alert">
          <span>Gagal menyegarkan data: {galat} Menampilkan data terakhir.</span>
          <button className="rounded border border-amber-300 bg-background px-3 py-1 font-label text-xs text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:text-amber-200 dark:hover:bg-amber-950" onClick={coba} type="button">
            Coba lagi
          </button>
        </div>
      ) : null}

      {galat && !data ? null : (
        <>
          <SegmentedMetrics data={data} />
          <main className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-12">
            <DailyUsage data={data} onRangeChange={setRange} range={range} />
            <DesktopStatus desktop={data?.desktop ?? null} onNavigate={onNavigate} />
          </main>
          <RecentSyncActivity activities={data?.recent_activity ?? []} onNavigate={onNavigate} />
        </>
      )}
    </div>
  );
}
