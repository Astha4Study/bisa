import {
  BellIcon,
  CircleHelpIcon,
  ExternalLinkIcon,
  FileSearchIcon,
  GaugeIcon,
  HandIcon,
  LogOutIcon,
  MenuIcon,
  MessageSquareIcon,
  MonitorSmartphoneIcon,
  MoreVerticalIcon,
  Trash2Icon,
  PlusIcon,
  SearchIcon,
  SettingsIcon,
  XIcon,
} from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { Logo } from '@/components/logo';
import { ButtonPrimary } from '@/components/pixel-button';
import { ThemeSwitcher } from '@/components/theme-switcher';
import { Badge } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { navGroups, type Screen } from '@/lib/nav';
import { type PeranAktif, roleLabel } from '@/lib/rbac';
import { cn } from '@/lib/utils';

const ikonHalaman: Record<Screen, typeof GaugeIcon> = {
  chat: MessageSquareIcon,
  overview: GaugeIcon,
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
  namaPengguna?: string;
  emailPengguna?: string;
  halaman: Screen;
  onNavigate: (screen: Screen) => void;
  onLogin?: () => void;
  onLogout?: () => void;
  onChatBaru?: () => void;
  riwayatChat?: RiwayatChatItem[];
  chatAktif?: string | null;
  onPilihChat?: (id: string) => void;
  onHapusChat?: (id: string) => void;
  children: ReactNode;
}

function TombolIkon({
  label,
  onClick,
  className,
  children,
}: {
  label: string;
  onClick?: () => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <button
      aria-label={label}
      className={cn(
        'inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition hover:bg-muted hover:text-foreground',
        className,
      )}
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
  namaPengguna,
  emailPengguna,
  halaman,
  onNavigate,
  onLogin,
  onLogout,
  onChatBaru,
  riwayatChat = [],
  chatAktif,
  onPilihChat,
  onHapusChat,
  children,
}: AppShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [menuChatId, setMenuChatId] = useState<string | null>(null);
  const namaTampil = namaPengguna || 'Owner UMKM';
  const emailTampil = emailPengguna || 'owner@bisa.app';
  const inisial = namaTampil.trim().charAt(0).toUpperCase() || 'B';

  function pilihHalaman(screen: Screen) {
    onNavigate(screen);
    setSidebarOpen(false);
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-background">
      {/* Top bar ala Docker Desktop */}
      <header className="flex h-11 shrink-0 items-center gap-2 border-b bg-card px-2.5 sm:gap-2.5 sm:px-3">
        <button
          aria-controls="app-sidebar"
          aria-expanded={sidebarOpen}
          aria-label="Buka menu"
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition hover:bg-muted hover:text-foreground lg:hidden"
          onClick={() => setSidebarOpen(true)}
          type="button"
        >
          <MenuIcon className="size-4" />
        </button>
        <Logo className="shrink-0" />
        <Badge className="hidden shrink-0 sm:inline-flex" tone="blue">
          Personal
        </Badge>

        <div className="relative ml-2 hidden min-w-0 max-w-xs flex-1 items-center md:flex lg:ml-4">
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

        <div className="ml-auto flex shrink-0 items-center gap-1">
          <TombolIkon className="hidden sm:inline-flex" label="Bantuan">
            <CircleHelpIcon className="size-4" />
          </TombolIkon>
          <TombolIkon className="hidden sm:inline-flex" label="Notifikasi">
            <BellIcon className="size-4" />
          </TombolIkon>
          <TombolIkon label="Pengaturan" onClick={() => pilihHalaman('policy')}>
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
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <button
                    aria-label="Menu pengguna"
                    className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    type="button"
                  />
                }
              >
                <span className="inline-flex size-8 items-center justify-center rounded-full border bg-muted font-label text-xs font-medium text-foreground">
                  {inisial}
                </span>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60 font-sans">
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="pointer-events-none flex items-center gap-2">
                    <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border bg-muted font-label text-xs font-medium text-foreground">
                      {inisial}
                    </span>
                    <div className="min-w-0">
                      <span className="block truncate font-medium text-foreground">
                        {namaTampil}
                      </span>
                      <span className="block max-w-full truncate text-muted-foreground text-xs">
                        {emailTampil}
                      </span>
                    </div>
                  </DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem onClick={onLogout}>
                    <LogOutIcon />
                    Keluar
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </header>

      <div className="relative flex min-h-0 flex-1">
        {sidebarOpen ? (
          <button
            aria-label="Tutup panel menu"
            className="fixed inset-0 z-40 bg-black/40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
            type="button"
          />
        ) : null}
        {/* Sidebar */}
        <aside
          className={cn(
            'fixed inset-y-0 left-0 z-50 flex w-60 shrink-0 flex-col border-r bg-card transition-transform duration-200 lg:static lg:z-auto lg:translate-x-0 lg:transition-none',
            sidebarOpen ? 'translate-x-0' : '-translate-x-full',
          )}
          id="app-sidebar"
        >
          <div className="flex items-center justify-between border-b p-3 lg:hidden">
            <Logo />
            <button
              aria-label="Tutup menu"
              className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition hover:bg-muted hover:text-foreground"
              onClick={() => setSidebarOpen(false)}
              type="button"
            >
              <XIcon className="size-4" />
            </button>
          </div>
          <div className="p-3">
            <ButtonPrimary
              className="w-full"
              onClick={() => {
                onChatBaru?.();
                setSidebarOpen(false);
              }}
            >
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
                      onClick={() => pilihHalaman(item.screen)}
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
                  <div className="relative flex items-center gap-1" key={item.id}>
                    <button
                      className={cn(
                        'flex min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-1.5 text-left font-sans text-xs transition',
                        chatAktif === item.id
                          ? 'bg-muted text-foreground'
                          : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                      )}
                      onClick={() => {
                        onPilihChat?.(item.id);
                        setSidebarOpen(false);
                      }}
                      type="button"
                    >
                      <span className="size-1.5 shrink-0 rounded-full bg-muted-foreground/50" />
                      <span className="truncate">{item.judul}</span>
                    </button>
                    {onHapusChat ? (
                      <button
                        aria-expanded={menuChatId === item.id}
                        aria-label={`Menu chat ${item.judul}`}
                        className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                        onClick={(e) => {
                          e.stopPropagation();
                          setMenuChatId((cur) => (cur === item.id ? null : item.id));
                        }}
                        type="button"
                      >
                        <MoreVerticalIcon className="size-3.5" />
                      </button>
                    ) : null}
                    {menuChatId === item.id && onHapusChat ? (
                      <div className="absolute top-full right-0 z-50 mt-1 w-28 rounded-md border bg-card p-1 shadow-md">
                        <button
                          className="flex w-full items-center gap-1.5 rounded-sm px-2 py-1.5 text-left font-sans text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                          onClick={(e) => {
                            e.stopPropagation();
                            setMenuChatId(null);
                            onHapusChat(item.id);
                          }}
                          type="button"
                        >
                          <Trash2Icon className="size-3.5" />
                          Hapus
                        </button>
                      </div>
                    ) : null}
                  </div>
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
      <footer className="flex min-h-7 shrink-0 flex-wrap items-center gap-x-4 gap-y-0.5 border-t bg-card px-3 py-1 font-label text-[10px] text-muted-foreground sm:py-0 sm:text-[11px]">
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
