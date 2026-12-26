import { useRouterState } from '@tanstack/react-router';
import { MenuIcon, XIcon } from 'lucide-react';
import React from 'react';
import { navLinks } from '@/components/header';
import { Link } from '@/components/link';
import { Portal, PortalBackdrop } from '@/components/portal';
import { Button } from '@/components/ui/button';
import { getToken } from '@/lib/auth';
import { cn } from '@/lib/utils';

export function MobileNav() {
  const [open, setOpen] = React.useState(false);
  const isLoggedIn = Boolean(getToken());
  const close = () => setOpen(false);
  const locationHref = useRouterState({
    select: (state) => state.location.href,
  });

  React.useEffect(() => {
    if (locationHref) setOpen(false);
  }, [locationHref]);

  React.useEffect(() => {
    const tutup = () => setOpen(false);
    window.addEventListener('bisa:close-mobile-nav', tutup);
    return () => window.removeEventListener('bisa:close-mobile-nav', tutup);
  }, []);

  return (
    <div className="md:hidden">
      <Button
        aria-controls="mobile-menu"
        aria-expanded={open}
        aria-label="Toggle menu"
        className="size-9 rounded border-2 border-slate-900 bg-blue-600 text-white shadow-[2px_2px_0_#0f172a] transition hover:translate-x-px hover:translate-y-px hover:bg-blue-700 hover:text-white hover:shadow-[1px_1px_0_#0f172a] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 md:hidden dark:border-slate-900 dark:bg-blue-600 dark:text-white [&_svg]:[image-rendering:pixelated] [&_svg]:[shape-rendering:crispEdges]"
        onClick={() => setOpen(!open)}
        size="icon"
        variant="outline"
      >
        {open ? (
          <XIcon className="size-4.5" />
        ) : (
          <MenuIcon className="size-4.5" />
        )}
      </Button>
      {open && (
        <Portal className="top-16" id="mobile-menu">
          <PortalBackdrop />
          <div
            className={cn(
              'data-[slot=open]:zoom-in-97 ease-out data-[slot=open]:animate-in',
              'size-full p-4',
            )}
            data-slot={open ? 'open' : 'closed'}
          >
            <div className="grid gap-y-2">
              {navLinks.map((link) => (
                <Button
                  className="justify-start"
                  key={link.label}
                  variant="ghost"
                  render={
                    <Link to={link.to} hash={link.hash} onClick={close} />
                  }
                  nativeButton={false}
                >
                  {link.label}
                </Button>
              ))}
            </div>
            <div className="mt-12 flex flex-col gap-2">
              <Button
                className="w-full justify-center border-2 border-slate-900 bg-white text-slate-900 shadow-[2px_2px_0_#0f172a] hover:bg-slate-50"
                variant="outline"
                render={<Link to="/demo" onClick={close} />}
                nativeButton={false}
              >
                Lihat demo
              </Button>
              <Button
                className="w-full justify-center border-2 border-slate-900 bg-blue-600 text-white shadow-[2px_2px_0_#0f172a] hover:bg-blue-700"
                render={
                  <Link
                    to={isLoggedIn ? '/workspace' : '/login'}
                    onClick={close}
                  />
                }
                nativeButton={false}
              >
                {isLoggedIn ? 'Dashboard' : 'Login'}
              </Button>
            </div>
          </div>
        </Portal>
      )}
    </div>
  );
}
