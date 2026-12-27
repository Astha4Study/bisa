import { useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

type Provider = "deepseek" | "glm";

type Model = {
  nama: string;
  kode: string;
  provider: Provider;
  context: string;
  input: string;
  inputRupiah: string;
  output: string;
  outputRupiah: string;
  cached: string;
  cachedClass: string;
  tugas: string;
};

const models: Model[] = [
  {
    nama: "DeepSeek V4.1 Flash",
    kode: "deepseek-flash • Off-peak 50% lebih murah",
    provider: "deepseek",
    context: "128K",
    input: "$0.30",
    inputRupiah: "~Rp 4.800",
    output: "$1.20",
    outputRupiah: "~Rp 19.200",
    cached: "$0.006",
    cachedClass: "text-emerald-700 dark:text-emerald-300",
    tugas: "Kasir POS, draf WhatsApp, rekap harian cepat",
  },
  {
    nama: "DeepSeek Reasoner",
    kode: "deepseek-reasoner • Penalaran bertahap",
    provider: "deepseek",
    context: "128K",
    input: "$0.30",
    inputRupiah: "~Rp 4.800",
    output: "$1.20",
    outputRupiah: "~Rp 19.200",
    cached: "$0.028",
    cachedClass: "text-emerald-700 dark:text-emerald-300",
    tugas: "Audit selisih kas, cek faktur jatuh tempo",
  },
  {
    nama: "DeepSeek V4 Pro",
    kode: "deepseek-v4-pro • Off-peak $0.66 / $1.98",
    provider: "deepseek",
    context: "128K",
    input: "$1.32",
    inputRupiah: "~Rp 21.120",
    output: "$3.96",
    outputRupiah: "~Rp 63.360",
    cached: "Cache aktif",
    cachedClass: "text-muted-foreground",
    tugas: "Analisis margin multi-cabang & negosiasi PO",
  },
  {
    nama: "GLM-4.7-FlashX",
    kode: "glm-4.7-flashx • Paling ekonomis",
    provider: "glm",
    context: "198K",
    input: "$0.07",
    inputRupiah: "~Rp 1.120",
    output: "$0.40",
    outputRupiah: "~Rp 6.400",
    cached: "~$0.01",
    cachedClass: "text-emerald-700 dark:text-emerald-300",
    tugas: "Parsing struk POS & klasifikasi stok masif",
  },
  {
    nama: "GLM-5.3-Flash",
    kode: "glm-5.3-flash • Konteks panjang 1M",
    provider: "glm",
    context: "1M",
    input: "$0.15",
    inputRupiah: "~Rp 2.400",
    output: "$0.50",
    outputRupiah: "~Rp 8.000",
    cached: "$0.03",
    cachedClass: "text-emerald-700 dark:text-emerald-300",
    tugas: "Pembacaan katalog & riwayat transaksi bulanan",
  },
  {
    nama: "GLM-4.7",
    kode: "glm-4.7 • Kinerja seimbang",
    provider: "glm",
    context: "200K",
    input: "$0.60",
    inputRupiah: "~Rp 9.600",
    output: "$2.20",
    outputRupiah: "~Rp 35.200",
    cached: "$0.11",
    cachedClass: "text-emerald-700 dark:text-emerald-300",
    tugas: "Orkestrasi sub-agent & ringkasan laporan laba rugi",
  },
  {
    nama: "GLM-5.3 Flagship",
    kode: "glm-5.3 • Model utama Z.ai",
    provider: "glm",
    context: "1M",
    input: "$1.40",
    inputRupiah: "~Rp 22.400",
    output: "$4.40",
    outputRupiah: "~Rp 70.400",
    cached: "$0.26",
    cachedClass: "text-emerald-700 dark:text-emerald-300",
    tugas: "Perencanaan strategis & eksekusi multi-tool kompleks",
  },
];

const kolom = ["Model & Provider", "Context", "Input / 1M Token", "Output / 1M Token", "Cached Input", "Rekomendasi Tugas UMKM"];

const filterProvider = [
  { value: "all", label: "Semua" },
  { value: "deepseek", label: "DeepSeek" },
  { value: "glm", label: "GLM (Z.ai)" },
] as const;

function Harga({ nilai, rupiah }: { nilai: string; rupiah: string }) {
  return (
    <div className="flex flex-col">
      <span className="font-label text-xs tabular-nums text-foreground">{nilai}</span>
      <span className="font-label text-[0.7rem] tabular-nums text-muted-foreground">{rupiah}</span>
    </div>
  );
}

export default function PriceAgent() {
  const [provider, setProvider] = useState<"all" | Provider>("all");
  const tampil = models.filter((model) => provider === "all" || model.provider === provider);

  return (
    <section className="overflow-hidden rounded-lg border bg-card shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b bg-muted/40 px-5 py-4 lg:px-6">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-title text-base font-semibold text-foreground">Daftar Tarif Resmi Token AI (GLM &amp; DeepSeek)</h2>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-label text-xs text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">Tarif Valid 2026</span>
          </div>
          <p className="max-w-2xl font-sans text-sm text-muted-foreground">Tarif per 1.000.000 token sesuai harga resmi API DeepSeek &amp; Z.ai (GLM), transparan tanpa markup tersembunyi.</p>
        </div>

        <div aria-label="Filter provider AI" className="inline-flex items-center gap-1 rounded-md border bg-muted/40 p-1" role="group">
          {filterProvider.map((item) => (
            <button aria-pressed={provider === item.value} className={cn("rounded-sm px-3 py-1 font-label text-xs transition-colors", provider === item.value ? "border bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")} key={item.value} onClick={() => setProvider(item.value)} type="button">
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <Table className="min-w-5xl border-collapse">
        <TableHeader>
          <TableRow className="bg-muted/40 hover:bg-muted/40">
            {kolom.map((judul) => (
              <TableHead className="px-4 py-3 font-label text-xs text-muted-foreground" key={judul}>
                {judul}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {tampil.map((model) => (
            <TableRow key={model.nama}>
              <TableCell className="px-4 py-3.5 whitespace-normal">
                <div className="flex flex-col gap-0.5">
                  <span className="font-title text-sm font-semibold text-foreground">{model.nama}</span>
                  <span className="font-label text-xs text-muted-foreground">{model.kode}</span>
                </div>
              </TableCell>
              <TableCell className="px-4 py-3.5 font-label text-xs tabular-nums text-foreground">{model.context}</TableCell>
              <TableCell className="px-4 py-3.5">
                <Harga nilai={model.input} rupiah={model.inputRupiah} />
              </TableCell>
              <TableCell className="px-4 py-3.5">
                <Harga nilai={model.output} rupiah={model.outputRupiah} />
              </TableCell>
              <TableCell className={cn("px-4 py-3.5 font-label text-xs tabular-nums", model.cachedClass)}>{model.cached}</TableCell>
              <TableCell className="px-4 py-3.5 whitespace-normal font-sans text-sm text-muted-foreground">{model.tugas}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </section>
  );
}
