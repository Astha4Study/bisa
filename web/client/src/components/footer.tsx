import { Download, ShieldCheck } from 'lucide-react';
import { Logo } from '@/components/icon';
import { Link } from '@/components/link';
import { ButtonPrimary } from '@/components/pixel-button';
import { ThemeSwitcher } from '@/components/theme-switcher';

const navGroups = [
  {
    title: 'Produk',
    label: 'Tautan produk',
    links: [
      { label: 'Fitur', to: '/features' as const },
      { label: 'Cara kerja', to: '/how-it-works' as const },
      { label: 'Keamanan', to: '/security' as const },
    ],
  },
  {
    title: 'Keamanan',
    label: 'Tautan keamanan',
    links: [
      { label: 'Keamanan', to: '/security' as const },
      { label: 'Unduh installer', to: '/download' as const },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto max-w-7xl px-5 py-12 lg:px-6 lg:py-14">
        <div className="grid grid-cols-1 gap-8 border-b border-border pb-10 md:grid-cols-12 lg:gap-10">
          <div className="flex flex-col items-start gap-3.5 md:col-span-5">
            <Link
              to="/"
              className="flex items-center gap-2.5 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <Logo />
            </Link>

            <p className="max-w-sm text-pretty font-sans text-sm leading-relaxed text-muted-foreground">
              Platform multi-agent AI adaptif untuk otomasi penjualan, kasir
              POS, dan operasional harian UMKM dengan kendali penuh di tangan
              pemilik.
            </p>

            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-muted px-3 py-1.5">
              <span
                className="inline-block size-2 rounded-full bg-emerald-500"
                aria-hidden="true"
              />
              <span className="font-label text-xs text-muted-foreground tabular-nums">
                v1.0 Desktop • Windows 10/11 (64-bit)
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6 md:col-span-4">
            {navGroups.map((group) => (
              <div key={group.title} className="flex flex-col gap-3">
                <span className="font-label text-xs tracking-wide text-foreground">
                  {group.title}
                </span>
                <nav aria-label={group.label} className="flex flex-col gap-2.5">
                  {group.links.map((link) => (
                    <Link
                      key={link.label}
                      to={link.to}
                      className="font-sans text-sm text-muted-foreground transition-colors hover:text-blue-600"
                    >
                      {link.label}
                    </Link>
                  ))}
                </nav>
              </div>
            ))}
          </div>

          <div className="flex flex-col items-start justify-between gap-4 md:col-span-3 md:items-end">
            <div className="flex w-full flex-col gap-1.5 rounded-md border border-border bg-muted p-4 md:text-right">
              <div className="flex items-center gap-1.5 text-blue-600 md:justify-end">
                <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
                <span className="font-label text-sm font-medium">
                  100% kendali owner
                </span>
              </div>
              <p className="text-pretty font-sans text-sm text-muted-foreground tabular-nums">
                Ukuran ringan 48 MB • Gratis untuk UMKM tanpa langganan awal.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-start justify-between gap-4 pt-6 sm:flex-row sm:items-center">
          <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
            <span className="font-sans text-sm text-muted-foreground tabular-nums">
              © 2026 BISA — Business intelligence &amp; smart automation.
            </span>
            <span
              className="hidden text-muted-foreground/50 sm:inline"
              aria-hidden="true"
            >
              •
            </span>
            <span className="font-sans text-sm text-muted-foreground">
              Dibangun untuk ekonomi digital UMKM.
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <ThemeSwitcher />
            <ButtonPrimary className="shrink-0 gap-2" to="/download">
              <Download className="size-4 shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap">Download BISA (.exe)</span>
            </ButtonPrimary>
          </div>
        </div>
      </div>
    </footer>
  );
}
