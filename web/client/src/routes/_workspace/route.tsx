import {
  createFileRoute,
  Outlet,
  useNavigate,
  useRouterState,
} from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { AppHeader } from '@/components/app-header';
import { AppSidebar } from '@/components/app-sidebar';
import SuperadminDashboard from '@/pages/superadmin/SuperadminDashboard';
import { WorkspaceShellSkeleton } from '@/components/skeleton';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { TooltipProvider } from '@/components/ui/tooltip';
import {
  clearSession,
  getSession,
  getToken,
  landingPathFor,
  me,
  saveSession,
  subscribeSession,
} from '@/lib/auth';
import { grid } from '@/lib/grid';
import { cn } from '@/lib/utils';

function WorkspaceLayout() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const navigate = useNavigate();
  const [siap, setSiap] = useState(false);
  const [peran, setPeran] = useState<string | null>(null);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      void navigate({ to: '/login' });
      return;
    }

    const cached = getSession();
    me()
      .then((fresh) => {
        saveSession({
          token,
          expires_at: cached?.expires_at ?? '',
          user: {
            ...fresh.user,
            avatar:
              fresh.user.avatar || cached?.user.avatar || fresh.user.avatar,
          },
          store: fresh.store,
          role: fresh.role,
          join_status: fresh.join_status,
          workspace: cached?.workspace ?? {
            id: fresh.store.id,
            name: fresh.store.name,
            slug: fresh.store.slug,
            role_name: fresh.role.name,
            is_system: fresh.role.is_system,
            plan: fresh.store.plan,
          },
        });
        if (
          fresh.join_status === 'pending' ||
          fresh.join_status === 'rejected'
        ) {
          void navigate({ to: '/join-pending' });
          return;
        }
        if (
          landingPathFor({
            role: fresh.role,
            store: fresh.store,
            join_status: fresh.join_status,
          }) === '/onboarding'
        ) {
          void navigate({ to: '/onboarding' });
          return;
        }
        setPeran(fresh.role?.name ?? '');
        setSiap(true);
      })
      .catch(() => {
        clearSession();
        void navigate({ to: '/login' });
      });
  }, [navigate]);

  useEffect(() => {
    return subscribeSession(() => {
      if (!getToken()) {
        setSiap(false);
        setPeran(null);
        void navigate({ to: '/login', replace: true });
      }
    });
  }, [navigate]);

  const diWorkspace =
    pathname === '/workspace' || pathname.startsWith('/workspace/');

  useEffect(() => {
    // Jangan ikut mengalihkan navigasi yang memang sedang keluar dari
    // workspace (mis. logout ke /login atau kembali ke landing page).
    if (!siap || !peran || !diWorkspace) return;
    if (peran === 'superadmin' && pathname !== '/workspace') {
      void navigate({ to: '/workspace' });
    } else if (peran === 'staff' && pathname !== '/workspace/tasks') {
      void navigate({ to: '/workspace/tasks' });
    } else if (peran !== 'staff' && pathname === '/workspace/tasks') {
      void navigate({ to: '/workspace' });
    }
  }, [diWorkspace, navigate, pathname, peran, siap]);

  const salahPeran =
    siap &&
    diWorkspace &&
    ((peran === 'staff' && pathname !== '/workspace/tasks') ||
      (peran !== 'staff' && pathname === '/workspace/tasks'));

  if (!siap || salahPeran) {
    return <WorkspaceShellSkeleton pathname={pathname} />;
  }

  // Superadmin memakai route /workspace yang sama, tampilan menyesuaikan role.
  if (peran === 'superadmin') {
    return <SuperadminDashboard />;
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
