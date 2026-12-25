import { ShieldCheckIcon, UserPlusIcon } from "lucide-react";
import { useState } from "react";
import { ButtonPrimary, ButtonSecondary } from "@/components/pixel-button";
import { Input } from "@/components/ui/input";
import { SelectBasic } from "@/components/ui/select-basic";
import { cn } from "@/lib/utils";

type KunciIzin = "pos" | "approve" | "policy";

type Peran = {
  id: string;
  nama: string;
  keterangan: string;
  terkunci?: boolean;
  izin: Record<KunciIzin, string>;
};

type Kolom = {
  kunci: KunciIzin;
  judul: string;
  teksTerkunci: string;
  opsi: { value: string; label: string }[];
};

const kolom: Kolom[] = [
  {
    kunci: "pos",
    judul: "Baca POS Lokal",
    teksTerkunci: "Diizinkan",
    opsi: [
      { value: "full", label: "Penuh" },
      { value: "shift", label: "Terbatas Shift" },
      { value: "stock", label: "Stok Saja" },
      { value: "deny", label: "Ditolak" },
    ],
  },
  {
    kunci: "approve",
    judul: "Approve Gate & PIN",
    teksTerkunci: "Penuh (PIN)",
    opsi: [
      { value: "pin", label: "Butuh PIN Owner" },
      { value: "deny", label: "Ditolak" },
    ],
  },
  {
    kunci: "policy",
    judul: "Ubah Policy",
    teksTerkunci: "Diizinkan",
    opsi: [
      { value: "allow", label: "Diizinkan" },
      { value: "deny", label: "Ditolak" },
    ],
  },
];

const peranAwal: Peran[] = [
  {
    id: "owner",
    nama: "Owner (Pak Budi)",
    keterangan: "Akses utama terkunci",
    terkunci: true,
    izin: { pos: "full", approve: "pin", policy: "allow" },
  },
  {
    id: "kasir",
    nama: "Kasir Shift",
    keterangan: "Operasional kasir harian",
    izin: { pos: "shift", approve: "deny", policy: "deny" },
  },
  {
    id: "gudang",
    nama: "Admin Gudang",
    keterangan: "Stok & draf PO pemasok",
    izin: { pos: "stock", approve: "deny", policy: "deny" },
  },
];

export default function AccessRights() {
  const [daftarPeran, setDaftarPeran] = useState<Peran[]>(peranAwal);
  const [panelBuka, setPanelBuka] = useState(false);
  const [namaPeran, setNamaPeran] = useState("");

  const ubahIzin = (idPeran: string, kunci: KunciIzin, nilai: string) => {
    setDaftarPeran((prev) => prev.map((peran) => (peran.id === idPeran ? { ...peran, izin: { ...peran.izin, [kunci]: nilai } } : peran)));
  };

  const simpanPeran = () => {
    const nama = namaPeran.trim();
    if (!nama) return;
    setDaftarPeran((prev) => [
      ...prev,
      {
        id: `peran-${Date.now()}`,
        nama,
        keterangan: "Peran kustom",
        izin: { pos: "deny", approve: "deny", policy: "deny" },
      },
    ]);
    setNamaPeran("");
    setPanelBuka(false);
  };

  const batalPeran = () => {
    setNamaPeran("");
    setPanelBuka(false);
  };

  return (
    <section className="flex flex-col rounded-lg border bg-card px-5 pt-5 pb-2 shadow-sm lg:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
        <div className="flex items-center gap-2">
          <ShieldCheckIcon className="size-4 text-foreground" />
          <h2 className="font-title text-base font-semibold tracking-tight text-foreground">Hak Akses Peran (RBAC)</h2>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-label text-xs tabular-nums text-muted-foreground">{daftarPeran.length} Peran Aktif</span>
          <ButtonPrimary onClick={() => setPanelBuka(true)} type="button">
            <UserPlusIcon className="size-4" />
            Peran Baru
          </ButtonPrimary>
        </div>
      </div>

      {panelBuka && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-md border bg-muted/40 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <Input className="h-8 w-56 rounded-sm font-label text-xs" onChange={(event) => setNamaPeran(event.target.value)} placeholder="Nama peran (mis. Supervisor)" value={namaPeran} />
            <ButtonPrimary disabled={namaPeran.trim() === ""} onClick={simpanPeran} type="button">
              Simpan
            </ButtonPrimary>
          </div>
          <ButtonSecondary onClick={batalPeran} type="button">
            Batal
          </ButtonSecondary>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full min-w-160 border-collapse text-left">
          <thead>
            <tr className="border-b">
              <th className="py-3 pr-4" scope="col">
                <span className="font-label text-xs text-muted-foreground">Peran</span>
              </th>
              {kolom.map((item, index) => (
                <th className={cn("py-3", index === kolom.length - 1 ? "pl-3" : "px-3")} key={item.kunci} scope="col">
                  <span className="font-label text-xs text-muted-foreground">{item.judul}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {daftarPeran.map((peran) => (
              <tr key={peran.id}>
                <td className="py-3.5 pr-4">
                  <div className="flex flex-col">
                    <span className="font-sans text-sm font-medium text-foreground">{peran.nama}</span>
                    <span className="font-label text-xs text-muted-foreground">{peran.keterangan}</span>
                  </div>
                </td>
                {kolom.map((item, index) => (
                  <td className={cn("py-3.5", index === kolom.length - 1 ? "pl-3" : "px-3")} key={item.kunci}>
                    {peran.terkunci ? <span className="font-label text-xs text-emerald-700 dark:text-emerald-300">{item.teksTerkunci}</span> : <SelectBasic className="h-8 rounded-sm bg-card" items={item.opsi} onValueChange={(nilai) => ubahIzin(peran.id, item.kunci, nilai)} value={peran.izin[item.kunci]} />}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
