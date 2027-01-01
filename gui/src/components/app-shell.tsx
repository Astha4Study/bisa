import { BellIcon, CircleHelpIcon, ExternalLinkIcon, FileSearchIcon, GaugeIcon, HandIcon, LogOutIcon, MenuIcon, MessageSquareIcon, MonitorSmartphoneIcon, MoreHorizontalIcon, PanelLeftCloseIcon, PanelLeftOpenIcon, PlusIcon, SearchIcon, SettingsIcon, Trash2Icon, XIcon } from "lucide-react";
import { type ReactNode, useState } from "react";
import { Logo } from "@/components/logo";
import { ButtonPrimary, tombolKotak } from "@/components/pixel-button";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { Badge } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { srcAvatarProfil } from "@/lib/avatar-profil";
import { navGroups, type Screen } from "@/lib/nav";
import { type PeranAktif, roleLabel } from "@/lib/rbac";
import { cn } from "@/lib/utils";

const ikonHalaman: Record<Screen, typeof GaugeIcon> = {
  chat: MessageSquareIcon,
  overview: GaugeIcon,
  "desktop-sync": MonitorSmartphoneIcon,
  "approval-gate": HandIcon,
  "audit-log": FileSearchIcon,
  policy: SettingsIcon,
};

const tombolIkon = "inline-flex size-8 shrink-0 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";
const itemNav = "relative flex h-9 shrink-0 items-center gap-3 overflow-hidden rounded px-3 text-left font-sans text-sm whitespace-nowrap transition-colors";
const itemAktif = "bg-muted font-medium text-foreground";
const itemPasif = "text-muted-foreground hover:bg-muted/60 hover:text-foreground";
const halus = "duration-200 ease-out motion-reduce:transition-none";

export interface RiwayatChatItem {
  id: string;
  judul: string;
}

interface AppShellProps {
  role: PeranAktif;
  namaUsaha: string;
  namaPengguna?: string;
  emailPengguna?: string;
  avatarPengguna?: string;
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

// Policy hanya diakses lewat ikon gear di topbar; tamu hanya boleh membuka Chat Agent.
function grupSidebarUntuk(role: PeranAktif) {
  return navGroups
    .map((grup) => ({
      ...grup,
      items: grup.items.filter((item) => (role === "guest" ? item.screen === "chat" : item.screen !== "policy")),
    }))
    .filter((grup) => grup.items.length > 0);
}

export function AppShell({ role, namaUsaha, namaPengguna, emailPengguna, avatarPengguna, halaman, onNavigate, onLogin, onLogout, onChatBaru, riwayatChat = [], chatAktif, onPilihChat, onHapusChat, children }: AppShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [ciut, setCiut] = useState(false);
  const namaTampil = namaPengguna || "Owner UMKM";
  const emailTampil = emailPengguna || "owner@bisa.app";
  const avatarTampil = srcAvatarProfil(avatarPengguna);
  const diChat = halaman === "chat";
  const grupSidebar = grupSidebarUntuk(role);

  // Teks memudar saat sidebar diciutkan (hanya di layar besar)
  const teks = cn("truncate transition-opacity", halus, ciut && "lg:opacity-0");
  // Blok yang dilipat habis saat sidebar diciutkan
  const lipat = cn("overflow-hidden transition-[max-height,opacity,visibility]", halus, ciut ? "lg:invisible lg:max-h-0 lg:opacity-0" : "max-h-40");

  function pilihHalaman(screen: Screen) {
    if (role === "guest" && screen !== "chat") return;
    onNavigate(screen);
    setDrawerOpen(false);
  }

  return (
    <div className="flex h-dvh max-h-dvh flex-col overflow-hidden bg-background">
      <div className="flex min-h-0 min-w-0 flex-1 overflow-hidden">
        {drawerOpen ? <button aria-label="Tutup panel menu" className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setDrawerOpen(false)} type="button" /> : null}

        {/* Sidebar setinggi layar, jadi garisnya lurus sampai atas */}
        <aside className={cn("fixed inset-y-0 left-0 z-50 flex w-60 shrink-0 flex-col overflow-hidden border-r bg-card transition-[width,transform,translate] lg:static lg:z-auto lg:translate-x-0", halus, drawerOpen ? "translate-x-0" : "-translate-x-full", ciut && "lg:w-14")} id="app-sidebar">
          <div className="flex h-12 shrink-0 items-center px-3" data-tauri-drag-region>
            <div className={cn("flex min-w-0 flex-1 items-center overflow-hidden transition-[flex-grow,opacity] [&_img]:h-5 [&_img]:w-auto [&_svg]:size-5 [&_span]:text-sm", halus, ciut && "lg:grow-0 lg:opacity-0")}>
              <Logo className="shrink-0" />
            </div>
            <button aria-label="Tutup menu" className={cn(tombolIkon, "lg:hidden")} onClick={() => setDrawerOpen(false)} type="button">
              <XIcon className="size-4" />
            </button>
            <button aria-controls="app-sidebar" aria-expanded={!ciut} aria-label={ciut ? "Buka sidebar" : "Ciutkan sidebar"} className={cn(tombolIkon, "hidden lg:inline-flex")} onClick={() => setCiut((v) => !v)} title={ciut ? "Buka sidebar" : "Ciutkan sidebar"} type="button">
              {ciut ? <PanelLeftOpenIcon className="size-4" /> : <PanelLeftCloseIcon className="size-4" />}
            </button>
          </div>

          <div className="p-2">
            <ButtonPrimary
              aria-label="Chat Baru"
              className={cn("h-9 w-full overflow-hidden rounded px-0", ciut && "lg:gap-0")}
              onClick={() => {
                onChatBaru?.();
                setDrawerOpen(false);
              }}
              title="Chat Baru"
            >
              <PlusIcon className="size-4 shrink-0" />
              <span className={cn("max-w-32 overflow-hidden whitespace-nowrap transition-[max-width,opacity]", halus, ciut && "lg:max-w-0 lg:opacity-0")}>Chat Baru</span>
            </ButtonPrimary>
          </div>

          <nav className="flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto px-2 py-1">
            {grupSidebar.map((grup, index) => (
              <div className="flex flex-col" key={grup.label}>
                {index > 0 ? <div role="separator" className={cn("mx-1 my-2 h-px shrink-0 bg-border transition-[margin]", halus, ciut && "lg:my-1")} /> : null}
                <span className={cn("max-h-6 shrink-0 overflow-hidden px-3 pb-1 font-label text-[11px] whitespace-nowrap text-muted-foreground transition-[max-height,padding,opacity]", halus, ciut && "lg:max-h-0 lg:pb-0 lg:opacity-0")}>{grup.label}</span>
                {grup.items.map((item) => {
                  const Icon = ikonHalaman[item.screen];
                  const aktif = halaman === item.screen;
                  return (
                    <button aria-current={aktif ? "page" : undefined} className={cn(itemNav, aktif ? itemAktif : itemPasif)} key={item.screen} onClick={() => pilihHalaman(item.screen)} title={item.title} type="button">
                      <Icon className={cn("size-4 shrink-0", aktif && "text-blue-600")} />
                      <span className={teks}>{item.title}</span>
                      {item.screen === "approval-gate" ? (
                        <>
                          <span className={cn("ml-auto rounded bg-amber-100 px-1.5 font-label text-[10px] text-amber-800 dark:bg-amber-900/60 dark:text-amber-200", ciut && "lg:hidden")}>2</span>
                          {ciut ? <span className="absolute top-1.5 right-2 hidden size-1.5 rounded-full bg-amber-500 lg:block" /> : null}
                        </>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            ))}

            {riwayatChat.length > 0 ? <div role="separator" className={cn("mx-1 my-2 h-px shrink-0 bg-border transition-[margin,opacity]", halus, ciut && "lg:my-0 lg:opacity-0")} /> : null}

            {riwayatChat.length > 0 ? (
              <div className={cn("flex flex-col gap-0.5 transition-[opacity,visibility]", halus, ciut && "lg:invisible lg:opacity-0")}>
                <span className="px-3 pb-1 font-label text-[11px] whitespace-nowrap text-muted-foreground">Riwayat Chat</span>
                {riwayatChat.map((item) => {
                  const aktif = diChat && chatAktif === item.id;
                  return (
                    <div className={cn("group flex items-center rounded", aktif ? itemAktif : itemPasif)} key={item.id}>
                      <button
                        className="min-w-0 flex-1 truncate px-3 py-1.5 text-left font-sans text-[13px]"
                        onClick={() => {
                          onPilihChat?.(item.id);
                          setDrawerOpen(false);
                        }}
                        title={item.judul}
                        type="button"
                      >
                        {item.judul}
                      </button>
                      {onHapusChat ? (
                        <DropdownMenu>
                          <DropdownMenuTrigger render={<button aria-label={`Menu chat ${item.judul}`} className="mr-1 inline-flex size-6 shrink-0 items-center justify-center rounded hover:bg-background focus-visible:opacity-100 aria-expanded:opacity-100 lg:opacity-0 lg:group-hover:opacity-100" type="button" />}>
                            <MoreHorizontalIcon className="size-3.5" />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-32 rounded font-sans">
                            <DropdownMenuItem className="text-red-600" onClick={() => onHapusChat(item.id)}>
                              <Trash2Icon />
                              Hapus
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            ) : null}
          </nav>

          <div className="flex shrink-0 flex-col border-t p-2">
            <div className={lipat}>
              <div className="flex w-56 flex-col gap-2 px-2 pb-2">
                <div className="flex justify-between font-label text-[11px]">
                  <span className="text-muted-foreground">Kuota pemakaian</span>
                  <span className="text-foreground tabular-nums">1,24 / 5 jt</span>
                </div>
                <div className="h-1 overflow-hidden rounded bg-muted">
                  <div className="h-full w-1/4 bg-blue-600" />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-sans text-xs text-foreground">{namaUsaha}</span>
                  <Badge tone="blue">{roleLabel(role)}</Badge>
                </div>
              </div>
            </div>
            <button className={cn(itemNav, itemPasif)} onClick={() => window.open("http://localhost:5173/workspace", "_blank")} title="Buka Web Dashboard" type="button">
              <ExternalLinkIcon className="size-4 shrink-0" />
              <span className={teks}>Buka Web Dashboard</span>
            </button>
          </div>
        </aside>

        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <header className="flex h-12 shrink-0 items-center gap-2 border-b bg-card px-2.5" data-tauri-drag-region>
            <button aria-controls="app-sidebar" aria-expanded={drawerOpen} aria-label="Buka menu" className={cn(tombolKotak, "lg:hidden")} onClick={() => setDrawerOpen(true)} type="button">
              <MenuIcon className="size-4" />
            </button>

            <div className="flex min-w-0 flex-1 justify-center self-stretch px-2" data-tauri-drag-region>
              {diChat ? null : (
                <div className="relative hidden w-full max-w-sm items-center self-center md:flex">
                  <SearchIcon className="pointer-events-none absolute left-2.5 size-4 text-muted-foreground" />
                  <input aria-label="Cari" className="h-8 w-full rounded border bg-background pl-8 pr-14 font-sans text-sm outline-none placeholder:text-muted-foreground focus-visible:border-blue-600" placeholder="Cari" />
                  <kbd className="absolute right-2 rounded border bg-muted px-1.5 font-label text-[10px] text-muted-foreground">Ctrl K</kbd>
                </div>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button aria-label="Bantuan" className={cn(tombolKotak, "hidden sm:inline-flex")} type="button">
                <CircleHelpIcon className="size-4" />
              </button>
              <button aria-label="Notifikasi" className={cn(tombolKotak, "hidden sm:inline-flex")} type="button">
                <BellIcon className="size-4" />
              </button>
              {role === "guest" ? null : (
                <button aria-label="Pengaturan" className={tombolKotak} onClick={() => pilihHalaman("policy")} type="button">
                  <SettingsIcon className="size-4" />
                </button>
              )}
              <ThemeSwitcher />
              {role === "guest" ? (
                <ButtonPrimary className="h-8 rounded px-3 py-1 text-xs" onClick={onLogin}>
                  Masuk
                </ButtonPrimary>
              ) : (
                <DropdownMenu>
                  <DropdownMenuTrigger render={<button aria-label="Menu pengguna" className={tombolKotak} type="button" />}>
                    <img alt="Avatar profil akun" className="size-full rounded-xs object-cover" height={32} src={avatarTampil} width={32} />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-60 rounded font-sans" sideOffset={8}>
                    <DropdownMenuGroup>
                      <DropdownMenuLabel className="pointer-events-none flex items-center gap-2">
                        <img alt="" className="size-8 shrink-0 rounded-sm border bg-muted/40 object-cover" height={32} src={avatarTampil} width={32} />
                        <span className="min-w-0">
                          <span className="block truncate font-medium text-foreground">{namaTampil}</span>
                          <span className="block truncate text-xs text-muted-foreground">{emailTampil}</span>
                        </span>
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

          <main className={cn("bg-grid min-h-0 min-w-0 flex-1", diChat ? "overflow-hidden" : "overflow-y-auto")}>{children}</main>
        </div>
      </div>

      <footer className="flex h-7 shrink-0 items-center gap-4 overflow-hidden whitespace-nowrap border-t bg-card px-3 font-label text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5 text-foreground">
          <span className="size-1.5 rounded-full bg-emerald-500" />
          Agen berjalan
        </span>
        <span>Antrean 2</span>
        <span className="hidden sm:inline">RAM 0,51 GB</span>
        <span className="ml-auto">v0.1.0</span>
      </footer>
    </div>
  );
}
