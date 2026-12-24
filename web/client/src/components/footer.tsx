import { Download, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/icon";

const navGroups = [
  {
    title: "Produk",
    label: "Tautan produk",
    links: [
      { label: "Arsitektur agen", href: "#fitur" },
      { label: "Cara kerja", href: "#cara-kerja" },
      { label: "Approval gate", href: "#fitur" },
      { label: "Aplikasi desktop", href: "#unduh" },
    ],
  },
  {
    title: "Keamanan",
    label: "Tautan keamanan",
    links: [
      { label: "Simulasi alur", href: "#cara-kerja" },
      { label: "Kontrol RBAC", href: "#fitur" },
      { label: "Audit log", href: "#cara-kerja" },
      { label: "Unduh installer", href: "#unduh" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-5 py-12 lg:px-6 lg:py-14">
        <div className="grid grid-cols-1 gap-8 border-b border-slate-200 pb-10 md:grid-cols-12 lg:gap-10">
          <div className="flex flex-col items-start gap-3.5 md:col-span-5">
            <a href="/" className="flex items-center gap-2.5 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600">
              <Logo />
              <span className="font-title text-xl font-bold tracking-tight text-slate-900">BISA</span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5">
                <span className="font-label text-xs text-emerald-700">AI for UMKM</span>
              </span>
            </a>

            <p className="max-w-sm text-pretty font-sans text-sm leading-relaxed text-slate-600">Platform multi-agent AI adaptif untuk otomasi penjualan, kasir POS, dan operasional harian UMKM dengan kendali penuh di tangan pemilik.</p>

            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5">
              <span className="inline-block size-2 rounded-full bg-emerald-500" aria-hidden="true" />
              <span className="font-label text-xs text-slate-600 tabular-nums">v1.0 Desktop • Windows 10/11 (64-bit)</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6 md:col-span-4">
            {navGroups.map((group) => (
              <div key={group.title} className="flex flex-col gap-3">
                <span className="font-label text-xs tracking-wide text-slate-900">{group.title}</span>
                <nav aria-label={group.label} className="flex flex-col gap-2.5">
                  {group.links.map((link) => (
                    <a key={link.label} href={link.href} className="font-sans text-sm text-slate-600 transition-colors hover:text-blue-600">
                      {link.label}
                    </a>
                  ))}
                </nav>
              </div>
            ))}
          </div>

          <div className="flex flex-col items-start justify-between gap-4 md:col-span-3 md:items-end">
            <div className="flex w-full flex-col gap-1.5 rounded-md border border-slate-200 bg-slate-50 p-4 md:text-right">
              <div className="flex items-center gap-1.5 text-blue-600 md:justify-end">
                <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
                <span className="font-label text-sm font-medium">100% kendali owner</span>
              </div>
              <p className="text-pretty font-sans text-sm text-slate-600 tabular-nums">Ukuran ringan 48 MB • Gratis untuk UMKM tanpa langganan awal.</p>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-start justify-between gap-4 pt-6 sm:flex-row sm:items-center">
          <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
            <span className="font-sans text-sm text-slate-600 tabular-nums">© 2026 BISA — Business intelligence &amp; smart automation.</span>
            <span className="hidden text-slate-300 sm:inline" aria-hidden="true">
              •
            </span>
            <span className="font-sans text-sm text-slate-600">Dibangun untuk ekonomi digital UMKM.</span>
          </div>

          <a href="#unduh" className="inline-flex shrink-0 items-center justify-center gap-2 rounded border-2 border-slate-900 bg-blue-600 px-5 py-2.5 font-label text-sm font-bold text-white shadow-[3px_3px_0_#0f172a] transition hover:translate-x-px hover:translate-y-px hover:shadow-[2px_2px_0_#0f172a] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600">
            <Download className="size-4 shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap">Download BISA (.exe)</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
