'use client';
import { Logo } from '@/components/icon';
import { MobileNav } from '@/components/mobile-nav';
import { Button } from '@/components/ui/button';
import { useScroll } from '@/hooks/use-scroll';
import { cn } from '@/lib/utils';

export const navLinks = [
  {
    label: 'Features',
    href: '#',
  },
  {
    label: 'Pricing',
    href: '#',
  },
  {
    label: 'About',
    href: '#',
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
          <a
            className="inline-flex items-center gap-2 rounded-md p-2 font-sans font-medium text-lg tracking-tight hover:bg-muted dark:hover:bg-muted/50"
            href="/"
          >
            <Logo />
            Bisa
          </a>
        </div>
        <div className="hidden items-center gap-2 md:flex">
          {navLinks.map((link) => (
            <Button
              key={link.label}
              render={<a href={link.href} />}
              nativeButton={false}
              variant="ghost"
            >
              {link.label}
            </Button>
          ))}
        </div>
        <div className="flex flex-1 items-center justify-end gap-2">
          <div className="hidden items-center gap-2 md:flex">
            <Button variant="outline">Sign In</Button>
            <Button>Get Started</Button>
          </div>
          <MobileNav />
        </div>
      </nav>
    </header>
  );
}
