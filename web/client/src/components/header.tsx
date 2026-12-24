'use client';
import { Logo } from '@/components/icon';
import { Link } from '@/components/link';
import { MobileNav } from '@/components/mobile-nav';
import { useScroll } from '@/hooks/use-scroll';
import { cn } from '@/lib/utils';

export const navLinks: {
  label: string;
  to: '/' | '/features' | '/how-it-works' | '/security' | '/download';
  hash?: string;
}[] = [
  {
    label: 'Fitur',
    to: '/features' as const,
  },
  {
    label: 'Cara Kerja',
    to: '/how-it-works' as const,
  },
  {
    label: 'Keamanan',
    to: '/security' as const,
  },
  {
    label: 'Unduh',
    to: '/download' as const,
  },
];

export function Header() {
  const scrolled = useScroll(10);

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 w-full border-transparent border-b font-sans transition-colors',
        {
          'border-border bg-background/70 backdrop-blur-md': scrolled,
        },
      )}
    >
      <nav className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-2 px-4">
        <div className="flex flex-1 items-center">
          <Link
            className="inline-flex shrink-0 items-center"
            onClick={() =>
              window.dispatchEvent(new Event('bisa:close-mobile-nav'))
            }
            to="/"
          >
            <Logo className="h-7" />
          </Link>
        </div>
        <div className="hidden items-center gap-1 md:flex">
          {navLinks.map((link) => (
            <Link
              key={link.label}
              activeOptions={{
                includeHash: Boolean(link.hash),
                exact: !link.hash,
              }}
              activeProps={{ className: 'text-blue-600' }}
              inactiveProps={{ className: 'text-foreground' }}
              className="rounded-md px-2.5 py-1.5 text-sm font-normal transition-colors hover:bg-muted dark:hover:bg-muted/50"
              hash={link.hash}
              to={link.to}
            >
              {link.label}
            </Link>
          ))}
        </div>
        <div className="flex flex-1 items-center justify-end gap-2">
          <div className="hidden items-center gap-2 md:flex">
            <Link
              className="inline-flex items-center gap-1.5 rounded border-2 border-slate-900 bg-white px-3 py-1.5 font-sans text-sm font-normal text-slate-900 shadow-[2px_2px_0_#0f172a] transition hover:translate-x-px hover:translate-y-px hover:shadow-[1px_1px_0_#0f172a] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600"
              to="/demo"
            >
              Lihat demo
            </Link>
            <Link
              className="inline-flex items-center gap-1.5 rounded border-2 border-slate-900 bg-blue-600 px-3 py-1.5 font-sans text-sm font-normal text-white shadow-[2px_2px_0_#0f172a] transition hover:translate-x-px hover:translate-y-px hover:shadow-[1px_1px_0_#0f172a] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600"
              to="/"
            >
              Dashboard
            </Link>
          </div>
          <MobileNav />
        </div>
      </nav>
    </header>
  );
}
