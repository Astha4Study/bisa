import { BellIcon, HelpCircleIcon } from 'lucide-react';
import { navLinksForRole } from '@/components/app-shared';
import { CustomTrigger } from '@/components/custom-trigger';
import { NavUser } from '@/components/nav-user';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { getSession } from '@/lib/auth';

export function AppHeader({ pathname }: { pathname?: string }) {
  const activeItem = navLinksForRole(getSession()?.role?.name).find(
    (item) => item.path === pathname,
  );

  return (
    <header className="sticky top-0 z-50 flex h-(--app-header-height) w-full shrink-0 items-center justify-between gap-2 border-b bg-background px-4 font-sans md:px-6">
      <div className="flex min-w-0 items-center gap-1.5">
        <CustomTrigger place="navbar" />
        <Breadcrumb className="min-w-0">
          <BreadcrumbList className="gap-0">
            <BreadcrumbItem className="gap-2">
              <span className="hidden text-muted-foreground [&>svg]:size-4 sm:inline-flex">
                {activeItem?.icon}
              </span>
              <BreadcrumbPage className="font-label text-xs">
                {activeItem?.title ?? 'Overview'}
              </BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>
      <div className="flex items-center gap-3">
        <Button size="icon-sm" variant="outline">
          <HelpCircleIcon />
        </Button>
        <Button aria-label="Notifications" size="icon-sm" variant="outline">
          <BellIcon />
        </Button>
        <Separator
          className="h-4 data-[orientation=vertical]:self-center"
          orientation="vertical"
        />
        <NavUser />
      </div>
    </header>
  );
}
