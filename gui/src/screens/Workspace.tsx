import {
  ExternalLinkIcon,
  FileSearchIcon,
  GaugeIcon,
  HandIcon,
  MonitorSmartphoneIcon,
  SettingsIcon,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Logo } from '@/components/logo';
import { ThemeSwitcher } from '@/components/theme-switcher';
import { Badge } from '@/components/ui/card';
import { navGroups, type Screen } from '@/lib/nav';
import { type Role, roleLabel } from '@/lib/rbac';
import { cn } from '@/lib/utils';
import { ApprovalGate } from './workspace/ApprovalGate';
import { Overview } from './workspace/Overview';
import { DesktopSync } from './workspace/DesktopSync';
import { AuditLog } from './workspace/AuditLog';
import { Policy } from './workspace/Policy';
import { AdminWorkspace } from './roles/AdminWorkspace';
import { KasirWorkspace } from './roles/KasirWorkspace';

interface WorkspaceProps {
  role: Role;
  namaUsaha: string;
}

const ikonHalaman: Record<Screen, typeof GaugeIcon> = {
  overview: GaugeIcon,
  'desktop-sync': MonitorSmartphoneIcon,
  'approval-gate': HandIcon,
  'audit-log': FileSearchIcon,
  policy: SettingsIcon,
};

export function Workspace({ role, namaUsaha }: WorkspaceProps) {
  const [halaman, setHalaman] = useState<Screen>('overview');

  if (role === 'staff') {
    return <KasirWorkspace namaUsaha={namaUsaha} />;
  }

  if (role === 'admin') {
    return <AdminWorkspace namaUsaha={namaUsaha} />;
  }

  const judul = useMemo(() => {
    for (const grup of navGroups) {
      for (const item of grup.items) {
        if (item.screen === halaman) return item.title;
      }
    }
    return 'Overview & Usage';
  }, [halaman]);

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <aside className="flex w-64 shrink-0 flex-col border-r bg-background">
        <div className="flex h-14 items-center justify-between border-b px-4">
          <Logo />
        </div>

        <nav className="flex flex-1 flex-col gap-5 overflow-y-auto px-3 py-4">
          {navGroups.map((grup) => (
            <div className="flex flex-col gap-1" key={grup.label}>
              <span className="px-2 font-label text-xs tracking-wide text-muted-foreground">
                {grup.label}
              </span>
              {grup.items.map((item) => {
                const Icon = ikonHalaman[item.screen];
                const aktif = halaman === item.screen;
                return (
                  <button
                    className={cn(
                      'flex items-center gap-2 rounded-md px-2 py-2 text-left font-sans text-sm transition',
                      aktif
                        ? 'bg-muted font-semibold text-foreground'
                        : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                    )}
                    key={item.screen}
                    onClick={() => setHalaman(item.screen)}
                    type="button"
                  >
                    <Icon className="size-4 shrink-0" />
                    <span className="truncate">{item.title}</span>
                    {item.screen === 'approval-gate' ? (
                      <span className="ml-auto rounded-full bg-amber-100 px-1.5 font-label text-[10px] text-amber-800 dark:bg-amber-900/60 dark:text-amber-200">
                        2
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="flex flex-col gap-3 border-t px-4 py-4">
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <span className="font-label text-xs text-muted-foreground">
                Kuota usage
              </span>
              <span className="font-label text-xs text-foreground">1,24 / 5 jt</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div className="h-full w-1/4 rounded-full bg-blue-600" />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <Badge tone="blue">{roleLabel(role)}</Badge>
            <ThemeSwitcher />
          </div>

          <button
            className="inline-flex items-center gap-1.5 rounded-md border border-border px-2 py-1.5 font-sans text-xs text-muted-foreground transition hover:bg-muted hover:text-foreground"
            onClick={() => window.open('http://localhost:3000/workspace', '_blank')}
            type="button"
          >
            <ExternalLinkIcon className="size-3.5" />
            Buka Web Dashboard
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center justify-between border-b bg-background px-6">
          <span className="font-label text-xs text-muted-foreground">
            {judul}
          </span>
          <span className="font-label text-xs text-muted-foreground">
            {namaUsaha}
          </span>
        </header>

        <main className="bg-grid flex-1 overflow-y-auto">
          <div className="mx-auto max-w-7xl px-6 py-6">
            {halaman === 'overview' ? (
              <Overview namaUsaha={namaUsaha} role={role} />
            ) : null}
            {halaman === 'desktop-sync' ? <DesktopSync role={role} /> : null}
            {halaman === 'approval-gate' ? <ApprovalGate role={role} /> : null}
            {halaman === 'audit-log' ? <AuditLog role={role} /> : null}
            {halaman === 'policy' ? <Policy role={role} /> : null}
          </div>
        </main>
      </div>
    </div>
  );
}
