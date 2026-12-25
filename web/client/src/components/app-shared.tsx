import {
  LayoutDashboardIcon,
  MonitorDownIcon,
  ScrollTextIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';

export type SidebarNavItem = {
  title: string;
  path?: string;
  icon?: ReactNode;
  subItems?: SidebarNavItem[];
};

export type SidebarNavGroup = {
  label: string;
  items: SidebarNavItem[];
};

export const navGroups: SidebarNavGroup[] = [
  {
    label: 'Workspace',
    items: [
      { title: 'Overview & Usage', path: '/workspace', icon: <LayoutDashboardIcon /> },
    ],
  },
  {
    label: 'Operasional',
    items: [
      {
        title: 'Desktop Sync (.exe)',
        path: '/workspace/desktop-sync',
        icon: <MonitorDownIcon />,
      },
      {
        title: 'Approval Gate',
        path: '/workspace/approval-gate',
        icon: <ShieldCheckIcon />,
      },
      {
        title: 'Audit Log',
        path: '/workspace/audit-log',
        icon: <ScrollTextIcon />,
      },
    ],
  },
  {
    label: 'Pengaturan',
    items: [
      {
        title: 'Pengaturan Policy',
        path: '/workspace/policy',
        icon: <SlidersHorizontalIcon />,
      },
    ],
  },
];

export const navLinks: SidebarNavItem[] = [
  ...navGroups.flatMap((group) =>
    group.items.flatMap((item) =>
      item.subItems?.length ? [item, ...item.subItems] : [item],
    ),
  ),
];
