import {
  createFileRoute,
  Outlet,
  useNavigate,
  useRouterState,
} from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { AppHeader } from '@/components/app-header';
import { AppSidebar } from '@/components/app-sidebar';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { TooltipProvider } from '@/components/ui/tooltip';
import { clearSession, getToken, landingPathFor, me, saveSession, getSession } from '@/lib/auth';
import { grid } from '@/lib/grid';
import { cn } from '@/lib/utils';

function WorkspaceLayout() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const navigate = useNavigate();
  const [siap, setSiap] = useState(false);

  useEffect(() => {
    if (!getToken()) {
      void navigate({ to: '/login' });
      return;
    }

    const cached = getSession();
    me()
      .then((fresh) => {
        if (cached) {
          saveSession({ ...cached, user: fresh.user, store: fresh.store, role: fresh.role });
        }
        if (landingPathFor({ role: fresh.role, store: fresh.store }) === '/onboarding') {
          void navigate({ to: '/onboarding' });
          return;
        }
        setSiap(true);
      })
      .catch(() => {
        clearSession();
        void navigate({ to: '/login' });
      });
  }, [navigate]);

  if (!siap) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-muted dark:bg-background">
        <span className="font-label text-xs text-muted-foreground">Memuat workspace…</span>
      </div>
    );
  }

  return (
    <TooltipProvider>
      <SidebarProvider
        className={cn(
          '[--app-wrapper-max-width:80rem]',
          '[--app-header-height:3rem]',
        )}
      >
        <AppSidebar pathname={pathname} />
        <SidebarInset className="bg-muted dark:bg-background">
          <AppHeader pathname={pathname} />
          <div
            className="mx-auto flex w-full max-w-(--app-wrapper-max-width) flex-1 flex-col p-4 md:p-6"
            style={grid}
          >
            <Outlet />
          </div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  );
}

export const Route = createFileRoute('/_workspace')({
  component: WorkspaceLayout,
});
