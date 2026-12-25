'use client';
import { Logo } from '@/components/icon';
import { Link } from '@/components/link';
import { MobileNav } from '@/components/mobile-nav';
import { ButtonPrimary, ButtonSecondary } from '@/components/pixel-button';
import { useScroll } from '@/hooks/use-scroll';
import { cn } from '@/lib/utils';

// shortcut: auth belum ada, semua dianggap belum login. Ganti dengan state session saat auth siap.
export const isLoggedIn = false;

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
            <ButtonSecondary to="/demo">Lihat demo</ButtonSecondary>
            <ButtonPrimary to={isLoggedIn ? '/workspace' : '/login'}>
              {isLoggedIn ? 'Dashboard' : 'Login'}
            </ButtonPrimary>
          </div>
          <MobileNav />
        </div>
      </nav>
    </header>
  );
}
