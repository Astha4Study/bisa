'use client';

import { SettingsIcon } from 'lucide-react';
import { AppSearch } from '@/components/app-search';
import { navGroupsForRole } from '@/components/app-shared';
import { CustomTrigger } from '@/components/custom-trigger';
import { Logo } from '@/components/icon';
import { Link } from '@/components/link';
import { ThemeSwitcher } from '@/components/theme-switcher';
import { Button } from '@/components/ui/button';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from '@/components/ui/sidebar';
import { getSession } from '@/lib/auth';
import { cn } from '@/lib/utils';

export function AppSidebar({ pathname }: { pathname?: string }) {
  const roleName = getSession()?.role?.name;
  const groups = navGroupsForRole(roleName);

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
        <Button
          className="px-0"
          nativeButton={false}
          render={<Link to="/" />}
          variant="ghost"
        >
          <Logo className="h-6" />
        </Button>
        <CustomTrigger place="sidebar" />
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <AppSearch />
        </SidebarGroup>
        {groups.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel className="font-label text-xs font-normal tracking-wide group-data-[collapsible=icon]:pointer-events-none">
              {group.label}
            </SidebarGroupLabel>
            <SidebarMenu>
              {group.items.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    className="font-normal data-active:font-semibold!"
                    isActive={item.path === pathname}
                    render={<Link to={item.path ?? '/workspace'} />}
                    tooltip={item.title}
                  >
                    {item.icon}
                    <span>{item.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter className="px-4">
        <div className="flex items-center pt-4 pb-2">
          <ThemeSwitcher variant="ghost" />
          {roleName !== 'staff' ? (
            <Button
              className="text-muted-foreground"
              nativeButton={false}
              render={<Link to="/workspace/settings" />}
              size="icon-sm"
              variant="ghost"
            >
              <SettingsIcon />
            </Button>
          ) : null}
        </div>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
