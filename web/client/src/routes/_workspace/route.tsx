import {
  createFileRoute,
  Outlet,
  useRouterState,
} from '@tanstack/react-router';
import { AppHeader } from '@/components/app-header';
import { AppSidebar } from '@/components/app-sidebar';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { TooltipProvider } from '@/components/ui/tooltip';
import { grid } from '@/lib/grid';
import { cn } from '@/lib/utils';

function WorkspaceLayout() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });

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
