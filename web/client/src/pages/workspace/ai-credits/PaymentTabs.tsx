import { CheckCircle2Icon, LockIcon, QrCodeIcon, WalletIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { ButtonPrimary, ButtonSecondary } from "@/components/pixel-button";
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const MIN_NOMINAL = 10000;
const JEDA_KETIK_MS = 800;

const paket = [
  {
    label: "Pemula",
    nilai: 50000,
    bonus: 0,
    token: "~6,5 Juta tok",
    deskripsi: "Cocok untuk uji coba 1 gerobak atau toko.",
  },
  {
    label: "Populer",
    nilai: 150000,
    bonus: 5,
    token: "~20,5 Juta tok",
    deskripsi: "Cukup untuk 1 bulan operasional UMKM.",
  },
  {
    label: "UMKM Aktif",
    nilai: 500000,
    bonus: 10,
    token: "~71,5 Juta tok",
    deskripsi: "Termasuk prioritas antrean agen.",
  },
  {
    label: "Multi-Cabang",
    nilai: 1000000,
    bonus: 15,
    token: "~150 Juta tok",
    deskripsi: "Ideal untuk beberapa cabang sekaligus.",
  },
];

const metode = [
  {
    nama: "QRIS Instan",
    fee: 0,
    catatan: "BCA Mobile, Livin, BRImo, GoPay, OVO, DANA.",
    badge: "Gratis Admin",
  },
  {
    nama: "Virtual Account",
    fee: 4000,
    catatan: "BCA, Mandiri, BNI, BRI, Permata.",
  },
  {
    nama: "E-Wallet",
    fee: 1500,
    catatan: "GoPay, OVO, DANA, ShopeePay.",
  },
  {
    nama: "Kartu Kredit / Debit",
    fee: 5000,
    catatan: "Visa, Mastercard, JCB.",
  },
];

const angka = (nilai: number) => nilai.toLocaleString("id-ID");
const rupiah = (nilai: number) => `Rp ${angka(nilai)}`;

export default function PaymentTabs() {
  const [paketAktif, setPaketAktif] = useState(paket[1]);
  // Disimpan sebagai digit mentah ("10000"), diformat hanya saat ditampilkan
  const [nominal, setNominal] = useState("");
  const [metodeAktif, setMetodeAktif] = useState(metode[0]);
  const [promo, setPromo] = useState("");
  const [promoAktif, setPromoAktif] = useState(false);
  const [dialogBuka, setDialogBuka] = useState(false);
  const [dibayar, setDibayar] = useState(false);
  const [sedangMengetik, setSedangMengetik] = useState(false);

  // Dianggap selesai mengetik setelah tidak ada ketikan selama JEDA_KETIK_MS
  useEffect(() => {
    if (!sedangMengetik) return;
    const timer = setTimeout(() => setSedangMengetik(false), JEDA_KETIK_MS);
    return () => clearTimeout(timer);
  }, [nominal, sedangMengetik]);

  const pakaiNominalSendiri = nominal !== "";
  const subtotal = pakaiNominalSendiri ? Number(nominal) : paketAktif.nilai;
  const nominalValid = subtotal >= MIN_NOMINAL;
  // Tombol langsung nonaktif, tapi peringatan merah menunggu user selesai
  const tampilkanError = !nominalValid && !sedangMengetik;
  const diskon = promoAktif ? Math.round(subtotal * 0.1) : 0;
  const ppn = Math.round((subtotal - diskon) * 0.11);
  const total = subtotal - diskon + metodeAktif.fee + ppn;

  const rincian = [
    { label: "Subtotal", nilai: rupiah(subtotal) },
    {
      label: "Biaya Admin",
      nilai: nominalValid ? rupiah(metodeAktif.fee) : "-",
    },
    { label: "PPN 11%", nilai: nominalValid ? rupiah(ppn) : "-" },
  ];

  return (
    <section className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
      <div className="flex flex-col gap-5 lg:col-span-7">
        <section className="flex flex-col gap-4 rounded-lg border bg-card p-5 shadow-sm">
          <div className="flex flex-col gap-0.5">
            <h2 className="font-title text-base font-semibold text-foreground">1. Pilih Nominal Token</h2>
            <p className="font-sans text-sm text-muted-foreground">Saldo berlaku selamanya dan otomatis terpotong sesuai token terpakai.</p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {paket.map((item) => (
              <button
                className={cn("flex flex-col gap-1.5 rounded-md border p-4 text-left transition-colors", !pakaiNominalSendiri && item.label === paketAktif.label ? "border-2 border-blue-600 bg-blue-50/40 dark:bg-blue-950/30" : "hover:bg-muted/50")}
                key={item.label}
                onClick={() => {
                  setPaketAktif(item);
                  setNominal("");
                  setSedangMengetik(false);
                  setDibayar(false);
                }}
                type="button"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-xs text-muted-foreground">{item.label}</span>
                  {item.bonus > 0 ? <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-label text-xs text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">+{item.bonus}% Bonus</span> : <span className="rounded-full bg-muted px-2 py-0.5 font-label text-xs text-muted-foreground">{item.token}</span>}
                </div>
                <span className="font-title text-lg font-semibold tabular-nums text-foreground">{rupiah(item.nilai)}</span>
                <span className="font-sans text-xs text-muted-foreground">{item.deskripsi}</span>
              </button>
            ))}
          </div>

          <label className="flex flex-col gap-1.5 rounded-md border bg-muted/40 p-3.5 sm:flex-row sm:items-center sm:justify-between">
            <span className="flex flex-col gap-0.5">
              <span className="font-label text-xs text-foreground">Atau masukkan nominal sendiri (min. {rupiah(MIN_NOMINAL)})</span>
              <span className="grid font-sans text-xs">
                <span className={cn("col-start-1 row-start-1 text-muted-foreground", tampilkanError && "invisible")}>Saldo berlaku selamanya tanpa masa kedaluwarsa.</span>
                <span className={cn("col-start-1 row-start-1 text-red-600", !tampilkanError && "invisible")}>Nominal minimal {rupiah(MIN_NOMINAL)}.</span>
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-2">
              <span className="font-label text-xs text-muted-foreground">Rp</span>
              <Input
                aria-invalid={tampilkanError}
                className="h-9 w-36 rounded-sm tabular-nums"
                inputMode="numeric"
                onChange={(event) => {
                  setNominal(
                    event.target.value
                      .replace(/\D/g, "") // buang titik & huruf
                      .replace(/^0+/, "") // buang nol di depan
                      .slice(0, 9),
                  );
                  setSedangMengetik(true);
                  setDibayar(false);
                }}
                onBlur={() => setSedangMengetik(false)}
                placeholder="250.000"
                value={pakaiNominalSendiri ? angka(Number(nominal)) : ""}
              />
            </span>
          </label>
        </section>
      </div>

      <aside className="flex flex-col gap-5 rounded-lg border bg-card p-5 shadow-sm lg:sticky lg:top-24 lg:col-span-5">
        <div className="flex items-center justify-between gap-2 border-b pb-4">
          <h2 className="font-title text-base font-semibold text-foreground">Ringkasan Pembayaran</h2>
          <span className="rounded-full bg-blue-50 px-2.5 py-0.5 font-label text-xs text-blue-700 dark:bg-blue-950 dark:text-blue-300">Aman • SSL</span>
        </div>

        <div className="flex flex-col gap-1.5 rounded-md border bg-muted/40 p-3.5">
          <span className="font-label text-xs text-muted-foreground">Top-Up Saldo Pay-As-You-Go</span>
          <span className="font-title text-sm font-semibold text-foreground">{pakaiNominalSendiri ? `Nominal ${rupiah(subtotal)}` : `${paketAktif.label} (${rupiah(paketAktif.nilai)}${paketAktif.bonus ? ` + ${paketAktif.bonus}% Bonus` : ""})`}</span>
          <span className={cn("self-start rounded-sm px-2 py-0.5 font-label text-xs tabular-nums", tampilkanError ? "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300" : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300")}>{nominalValid ? `Estimasi ~${Math.round(subtotal / 7700)}K token Flash` : tampilkanError ? `Kurang ${rupiah(MIN_NOMINAL - subtotal)} lagi` : "Estimasi -"}</span>
        </div>

        <label className="flex flex-col gap-1.5">
          <span className="font-label text-xs text-foreground">Kode Promo (coba: UMKMHEMAT)</span>
          <span className="flex items-center gap-2">
            <Input className="h-9 flex-1 rounded-sm uppercase" onChange={(event) => setPromo(event.target.value)} placeholder="Masukkan kode promo" value={promo} />
            <ButtonSecondary className="h-9" onClick={() => setPromoAktif(promo.trim().toUpperCase() === "UMKMHEMAT")} type="button">
              Terapkan
            </ButtonSecondary>
          </span>
        </label>

        <div className="flex flex-col gap-2.5 border-t pt-4">
          {rincian.map((baris) => (
            <div className="flex items-center justify-between gap-2" key={baris.label}>
              <span className="font-sans text-sm text-muted-foreground">{baris.label}</span>
              <span className="font-label text-xs tabular-nums text-foreground">{baris.nilai}</span>
            </div>
          ))}
          {promoAktif ? (
            <div className="flex items-center justify-between gap-2">
              <span className="font-sans text-sm text-emerald-700 dark:text-emerald-300">Diskon Promo 10%</span>
              <span className="font-label text-xs tabular-nums text-emerald-700 dark:text-emerald-300">{nominalValid ? `-${rupiah(diskon)}` : "-"}</span>
            </div>
          ) : null}
          <div className="flex items-center justify-between gap-2 border-t pt-3">
            <span className="font-title text-sm font-semibold text-foreground">Total Bayar</span>
            <span className="font-title text-lg font-semibold tabular-nums text-blue-600">{nominalValid ? rupiah(total) : "-"}</span>
          </div>
        </div>

        {nominalValid ? (
          <ButtonPrimary
            className="w-full py-2.5"
            onClick={() => {
              setDibayar(false);
              setDialogBuka(true);
            }}
            type="button"
          >
            <LockIcon className="size-4" />
            Bayar Sekarang
          </ButtonPrimary>
        ) : (
          <ButtonSecondary className="w-full cursor-not-allowed py-2.5 opacity-60" disabled type="button">
            <LockIcon className="size-4" />
            Bayar Sekarang
          </ButtonSecondary>
        )}

        {dibayar ? (
          <div className="flex flex-col gap-1.5 rounded-md border bg-emerald-50 p-4 dark:bg-emerald-950/40">
            <span className="inline-flex items-center gap-2 font-title text-sm font-semibold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2Icon className="size-4" />
              Pembayaran Berhasil
            </span>
            <span className="font-sans text-xs text-emerald-700 dark:text-emerald-300">Saldo token bertambah dan siap dipakai seluruh agen BISA.</span>
          </div>
        ) : null}
      </aside>

      <AlertDialog onOpenChange={setDialogBuka} open={dialogBuka}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Pilih Metode Pembayaran</AlertDialogTitle>
            <AlertDialogDescription>
              Bayar {rupiah(total)} untuk {rupiah(subtotal)} saldo token. Saldo masuk otomatis dalam hitungan detik.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="flex flex-col gap-2">
            {metode.map((item) => (
              <button className={cn("flex items-start gap-3 rounded-md border p-3 text-left transition-colors", item.nama === metodeAktif.nama ? "border-2 border-blue-600 bg-blue-50/40 dark:bg-blue-950/30" : "hover:bg-muted/50")} key={item.nama} onClick={() => setMetodeAktif(item)} type="button">
                {item.nama === "QRIS Instan" ? <QrCodeIcon className="mt-0.5 size-4 shrink-0 text-blue-600" /> : <WalletIcon className="mt-0.5 size-4 shrink-0 text-blue-600" />}
                <span className="flex flex-col gap-0.5">
                  <span className="inline-flex items-center gap-2 font-title text-sm font-semibold text-foreground">
                    {item.nama}
                    {item.badge ? <span className="rounded-sm bg-emerald-50 px-1.5 py-0.5 font-label text-xs text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">{item.badge}</span> : null}
                  </span>
                  <span className="font-sans text-xs text-muted-foreground">
                    {item.catatan} • Admin {rupiah(item.fee)}
                  </span>
                </span>
              </button>
            ))}
          </div>

          <AlertDialogFooter>
            <ButtonSecondary onClick={() => setDialogBuka(false)} type="button">
              Batal
            </ButtonSecondary>
            <ButtonPrimary
              onClick={() => {
                setDibayar(true);
                setDialogBuka(false);
              }}
              type="button"
            >
              <LockIcon className="size-4" />
              Bayar {rupiah(total)}
            </ButtonPrimary>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
