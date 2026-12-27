import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
} from '@/components/ui/sidebar';
import { Skeleton } from '@/components/ui/skeleton';
import { grid } from '@/lib/grid';
import { cn } from '@/lib/utils';
import { WorkspacePageSkeleton } from './workspace-page-skeleton';

// Panjang batang menu mengikuti panjang judul aslinya di app-shared.tsx.
const navGroups = [
  { label: 'w-16', items: ['w-[91px]', 'w-[52px]'] },
  { label: 'w-20', items: ['w-[124px]', 'w-[85px]', 'w-[59px]'] },
  { label: 'w-20', items: ['w-[110px]'] },
];

function AppSidebarSkeleton() {
  return (
    <Sidebar
      className={cn(
        '*:data-[slot=sidebar-inner]:bg-background',
        'font-sans transition-[left,right,top,width] group-data-[collapsible=offcanvas]:top-[calc(var(--app-header-height)*0.5)]',
      )}
      collapsible="offcanvas"
      variant="sidebar"
    >
      <SidebarHeader className="h-(--app-header-height,3rem) flex-row items-center justify-between">
        <Skeleton className="h-6 w-[72px] rounded-sm" />
        <Skeleton className="size-7 rounded-lg" />
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <Skeleton className="h-8 w-full rounded-lg" />
        </SidebarGroup>
        {navGroups.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel className="font-label text-xs font-normal tracking-wide">
              <Skeleton className={cn('h-3 rounded-sm', group.label)} />
            </SidebarGroupLabel>
            <SidebarMenu>
              {group.items.map((width) => (
                <SidebarMenuItem key={width}>
                  <div className="flex h-8 items-center gap-2 p-2">
                    <Skeleton className="size-4 shrink-0 rounded-sm" />
                    <Skeleton
                      className={cn('h-3.5 shrink-0 rounded-sm', width)}
                    />
                  </div>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter className="px-4">
        <div className="flex items-center pt-4 pb-2">
          <Skeleton className="size-7 rounded-lg" />
          <Skeleton className="size-7 rounded-lg" />
        </div>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}

function AppHeaderSkeleton() {
  return (
    <header className="sticky top-0 z-50 flex h-(--app-header-height) w-full shrink-0 items-center justify-between gap-2 border-b bg-background px-4 font-sans md:px-6">
      <div className="flex min-w-0 items-center gap-1.5">
        <Skeleton className="size-7 rounded-lg" />
        <div className="flex items-center gap-2">
          <Skeleton className="hidden size-4 rounded-sm sm:block" />
          <Skeleton className="h-3 w-28 rounded-sm" />
        </div>
      </div>
      <div className="flex items-center gap-3">
        <Skeleton className="size-7 rounded-lg" />
        <Skeleton className="size-7 rounded-lg" />
        <span aria-hidden="true" className="h-4 w-px bg-border" />
        <Skeleton className="size-8 rounded-full" />
      </div>
    </header>
  );
}

/**
 * Kerangka penuh halaman workspace (sidebar + header + isi) yang tampil saat
 * sesi masih dimuat, sehingga tata letak tidak melompat setelah data siap.
 */
export function WorkspaceShellSkeleton({ pathname }: { pathname?: string }) {
  return (
    <SidebarProvider
      aria-busy="true"
      className={cn(
        '[--app-wrapper-max-width:80rem]',
        '[--app-header-height:3rem]',
      )}
    >
      <AppSidebarSkeleton />
      <SidebarInset className="bg-muted dark:bg-background">
        <AppHeaderSkeleton />
        <div
          className="mx-auto flex w-full max-w-(--app-wrapper-max-width) flex-1 flex-col p-4 md:p-6"
          style={grid}
        >
          <span className="sr-only" role="status">
            Memuat workspace…
          </span>
          <WorkspacePageSkeleton pathname={pathname} />
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
