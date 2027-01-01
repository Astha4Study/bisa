'use client';

import { LogOutIcon, SettingsIcon, UserIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from '@/components/link';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { getSession, logout, subscribeSession } from '@/lib/auth';
import { srcAvatarProfil } from '@/lib/avatar-profil';

export function NavUser() {
  const [session, setSession] = useState(() => getSession());

  useEffect(() => subscribeSession(() => setSession(getSession())), []);

  const roleName = session?.role?.name;
  const user = {
    name: session?.user.name || 'Owner UMKM',
    email: session?.user.email || 'owner@bisa.app',
    avatar: srcAvatarProfil(session?.user.avatar),
  };

  const keluar = async () => {
    try {
      await logout();
    } catch {
      // Sesi lokal sudah dibersihkan oleh logout().
    }
    // Reload penuh ke /login membuang seluruh state workspace (layout, polling,
    // dan cache router) sehingga tidak ada sisa tampilan sesi sebelumnya.
    window.location.replace('/login');
  };

  return (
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
        <Avatar className="size-8">
          <AvatarImage src={user.avatar} />
          <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60 font-sans">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="pointer-events-none flex items-center gap-2">
            <Avatar className="isolate size-8">
              <AvatarImage src={user.avatar} />
              <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
            </Avatar>
            <div>
              <span className="font-medium text-foreground">{user.name}</span>{' '}
              <br />
              <div className="max-w-full overflow-hidden text-ellipsis whitespace-nowrap text-muted-foreground text-xs">
                {user.email}
              </div>
            </div>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        {roleName !== 'staff' ? (
          <>
            <DropdownMenuGroup>
              <DropdownMenuItem render={<Link to="/workspace/settings" />}>
                <UserIcon />
                Akun &amp; Policy
              </DropdownMenuItem>
              <DropdownMenuItem render={<Link to="/workspace/settings" />}>
                <SettingsIcon />
                Pengaturan
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
          </>
        ) : null}
        <DropdownMenuGroup>
          <DropdownMenuItem onClick={() => void keluar()}>
            <LogOutIcon />
            Keluar
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
