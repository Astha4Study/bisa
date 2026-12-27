export type Screen =
  | 'chat'
  | 'overview'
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
      { screen: 'desktop-sync', title: 'Folder & Database' },
      { screen: 'approval-gate', title: 'Approval Gate' },
      { screen: 'audit-log', title: 'Audit Log' },
    ],
  },
  {
    label: 'Pengaturan',
    items: [{ screen: 'policy', title: 'Pengaturan Policy' }],
  },
];
