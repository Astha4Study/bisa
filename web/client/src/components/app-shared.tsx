import {
  ClipboardListIcon,
  CoinsIcon,
  LayoutDashboardIcon,
  MailIcon,
  MonitorSmartphoneIcon,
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
      {
        title: 'Overview & Usage',
        path: '/workspace',
        icon: <LayoutDashboardIcon />,
      },
      {
        title: 'Token AI',
        path: '/workspace/ai-credits',
        icon: <CoinsIcon />,
      },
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
        title: 'Perangkat Masuk',
        path: '/workspace/devices',
        icon: <MonitorSmartphoneIcon />,
      },
      {
        title: 'Pengaturan Policy',
        path: '/workspace/policy',
        icon: <SlidersHorizontalIcon />,
      },
      {
        title: 'Template Email',
        path: '/workspace/email-template',
        icon: <MailIcon />,
      },
    ],
  },
];

const staffNavGroups: SidebarNavGroup[] = [
  {
    label: 'Operasional',
    items: [
      {
        title: 'Tugas Saya',
        path: '/workspace/tasks',
        icon: <ClipboardListIcon />,
      },
    ],
  },
];

export function navGroupsForRole(roleName?: string): SidebarNavGroup[] {
  return roleName === 'staff' ? staffNavGroups : navGroups;
}

function flattenNavItems(groups: SidebarNavGroup[]): SidebarNavItem[] {
  return groups.flatMap((group) =>
    group.items.flatMap((item) =>
      item.subItems?.length ? [item, ...item.subItems] : [item],
    ),
  );
}

export function navLinksForRole(roleName?: string): SidebarNavItem[] {
  return flattenNavItems(navGroupsForRole(roleName));
}

export const navLinks: SidebarNavItem[] = flattenNavItems(navGroups);
