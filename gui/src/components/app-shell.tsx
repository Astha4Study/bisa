import {
  BellIcon,
  CircleHelpIcon,
  ExternalLinkIcon,
  FileSearchIcon,
  GaugeIcon,
  HandIcon,
  MessageSquareIcon,
  MonitorSmartphoneIcon,
  PlusIcon,
  ReceiptTextIcon,
  SearchIcon,
  SettingsIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Logo } from '@/components/logo';
import { ButtonPrimary } from '@/components/pixel-button';
import { ThemeSwitcher } from '@/components/theme-switcher';
import { Badge } from '@/components/ui/card';
import { navGroups, type Screen } from '@/lib/nav';
import { type PeranAktif, roleLabel } from '@/lib/rbac';
import { cn } from '@/lib/utils';

const ikonHalaman: Record<Screen, typeof GaugeIcon> = {
  chat: MessageSquareIcon,
  overview: GaugeIcon,
  kasir: ReceiptTextIcon,
  'desktop-sync': MonitorSmartphoneIcon,
  'approval-gate': HandIcon,
  'audit-log': FileSearchIcon,
  policy: SettingsIcon,
};

export interface RiwayatChatItem {
  id: string;
  judul: string;
}

interface AppShellProps {
  role: PeranAktif;
  namaUsaha: string;
  halaman: Screen;
  onNavigate: (screen: Screen) => void;
  onLogin?: () => void;
  onLogout?: () => void;
  onChatBaru?: () => void;
  riwayatChat?: RiwayatChatItem[];
  chatAktif?: string | null;
  onPilihChat?: (id: string) => void;
  children: ReactNode;
}

function TombolIkon({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick?: () => void;
  children: ReactNode;
}) {
  return (
    <button
      aria-label={label}
      className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition hover:bg-muted hover:text-foreground"
      onClick={onClick}
      type="button"
    >
      {children}
    </button>
  );
}

export function AppShell({
  role,
  namaUsaha,
  halaman,
  onNavigate,
  onLogin,
  onLogout,
  onChatBaru,
  riwayatChat = [],
  chatAktif,
  onPilihChat,
  children,
}: AppShellProps) {
  return (
    <div className="flex h-screen flex-col overflow-hidden bg-background">
      {/* Top bar ala Docker Desktop */}
      <header className="flex h-11 shrink-0 items-center gap-2.5 border-b bg-card px-3">
        <Logo />
        <Badge tone="blue">Personal</Badge>

        <div className="relative ml-4 hidden w-full max-w-xs items-center md:flex">
          <SearchIcon className="pointer-events-none absolute left-2.5 size-4 text-muted-foreground" />
          <input
            aria-label="Cari"
            className="h-8 w-full rounded-md border bg-background pl-8 pr-14 font-sans text-sm outline-none placeholder:text-muted-foreground focus-visible:border-blue-600"
            placeholder="Cari"
          />
          <kbd className="absolute right-2 rounded border bg-muted px-1.5 font-label text-[10px] text-muted-foreground">
            Ctrl K
          </kbd>
        </div>

        <div className="ml-auto flex items-center gap-1">
          <TombolIkon label="Bantuan">
            <CircleHelpIcon className="size-4" />
          </TombolIkon>
          <TombolIkon label="Notifikasi">
            <BellIcon className="size-4" />
          </TombolIkon>
          <TombolIkon label="Pengaturan" onClick={() => onNavigate('policy')}>
            <SettingsIcon className="size-4" />
          </TombolIkon>
          <ThemeSwitcher />
          {role === 'guest' ? (
            <ButtonPrimary
              className="h-8 px-3 py-1 text-xs"
              onClick={onLogin}
            >
              Masuk
            </ButtonPrimary>
          ) : (
            <button
              aria-label="Keluar"
              className="inline-flex h-8 items-center rounded-md border px-2.5 font-sans text-xs text-muted-foreground transition hover:bg-muted hover:text-foreground"
              onClick={onLogout}
              type="button"
            >
              Keluar
            </button>
          )}
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* Sidebar */}
        <aside className="flex w-60 shrink-0 flex-col border-r bg-card">
          <div className="p-3">
            <ButtonPrimary className="w-full" onClick={onChatBaru}>
              <PlusIcon className="size-4" />
              Chat Baru
            </ButtonPrimary>
          </div>

          <nav className="flex flex-1 flex-col gap-4 overflow-y-auto px-2 pb-3">
            {navGroups.map((grup) => (
              <div className="flex flex-col gap-0.5" key={grup.label}>
                <span className="px-2 pb-1 font-label text-[11px] tracking-wide text-muted-foreground">
                  {grup.label}
                </span>
                {grup.items.map((item) => {
                  const Icon = ikonHalaman[item.screen];
                  const aktif = halaman === item.screen;
                  return (
                    <button
                      className={cn(
                        'relative flex items-center gap-2 rounded-md px-2 py-1.5 text-left font-sans text-sm transition',
                        aktif
                          ? 'bg-blue-600/10 font-semibold text-foreground before:absolute before:inset-y-1 before:left-0 before:w-[3px] before:rounded-full before:bg-blue-600'
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                      )}
                      key={item.screen}
                      onClick={() => onNavigate(item.screen)}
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

            {riwayatChat.length > 0 ? (
              <div className="flex flex-col gap-0.5">
                <span className="px-2 pb-1 font-label text-[11px] tracking-wide text-muted-foreground">
                  Riwayat Chat
                </span>
                {riwayatChat.map((item) => (
                  <button
                    className={cn(
                      'flex items-center gap-2 rounded-md px-2 py-1.5 text-left font-sans text-xs transition',
                      chatAktif === item.id
                        ? 'bg-muted text-foreground'
                        : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                    )}
                    key={item.id}
                    onClick={() => onPilihChat?.(item.id)}
                    type="button"
                  >
                    <span className="size-1.5 shrink-0 rounded-full bg-muted-foreground/50" />
                    <span className="truncate">{item.judul}</span>
                  </button>
                ))}
              </div>
            ) : null}
          </nav>

          <div className="flex flex-col gap-2 border-t px-3 py-3">
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <span className="font-label text-xs text-muted-foreground">
                  Kuota usage
                </span>
                <span className="font-label text-xs text-foreground">
                  1,24 / 5 jt
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div className="h-full w-1/4 rounded-full bg-blue-600" />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <Badge tone="blue">{roleLabel(role)}</Badge>
              <span className="truncate font-label text-[10px] text-muted-foreground">
                {namaUsaha}
              </span>
            </div>

            <button
              className="inline-flex items-center gap-1.5 rounded-md border border-border px-2 py-1.5 font-sans text-xs text-muted-foreground transition hover:bg-muted hover:text-foreground"
              onClick={() => window.open('http://localhost:5173/workspace', '_blank')}
              type="button"
            >
              <ExternalLinkIcon className="size-3.5" />
              Buka Web Dashboard
            </button>
          </div>
        </aside>

        <main className="bg-grid min-w-0 flex-1 overflow-y-auto">{children}</main>
      </div>

      {/* Status bar ala Docker Desktop */}
      <footer className="flex h-7 shrink-0 items-center gap-4 border-t bg-card px-3 font-label text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5 text-foreground">
          <span className="size-1.5 rounded-full bg-emerald-500" />
          Agen berjalan
        </span>
        <span>Token 1,24 jt</span>
        <span>Antrean 2</span>
        <span>RAM 0,51 GB</span>
        <span className="ml-auto">v0.1.0</span>
      </footer>
    </div>
  );
}
