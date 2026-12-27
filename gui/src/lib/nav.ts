export type Screen =
  | 'chat'
  | 'overview'
  | 'kasir'
  | 'desktop-sync'
  | 'approval-gate'
  | 'audit-log'
  | 'policy';

export interface NavItem {
  screen: Screen;
  title: string;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const navGroups: NavGroup[] = [
  {
    label: 'Workspace',
    items: [
      { screen: 'chat', title: 'Chat Agent' },
      { screen: 'overview', title: 'Overview & Usage' },
    ],
  },
  {
    label: 'Operasional',
    items: [
      { screen: 'kasir', title: 'Kasir POS' },
      { screen: 'desktop-sync', title: 'Desktop Sync (.exe)' },
      { screen: 'approval-gate', title: 'Approval Gate' },
      { screen: 'audit-log', title: 'Audit Log' },
    ],
  },
  {
    label: 'Pengaturan',
    items: [{ screen: 'policy', title: 'Pengaturan Policy' }],
  },
];
