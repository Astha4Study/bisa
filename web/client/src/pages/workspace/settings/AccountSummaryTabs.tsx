import {
  BadgeCheckIcon,
  MonitorSmartphoneIcon,
  ShieldCheckIcon,
  UserIcon,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  getSession,
  listDevices,
  revokeDevice,
  type Session,
  type SignedDevice,
} from '@/lib/auth';
import { srcAvatarProfil } from '@/lib/avatar-profil';
import { cn } from '@/lib/utils';
import DevicesTab from './DevicesTab';
import ProfileDetailsTab from './ProfileDetailsTab';
import SecurityTab from './SecurityTab';

type TabId = 'profile' | 'security' | 'devices';

const tabs: { id: TabId; label: string; icon: typeof UserIcon }[] = [
  { id: 'profile', label: 'Profil & Nama', icon: UserIcon },
  { id: 'security', label: 'Keamanan & 2FA', icon: ShieldCheckIcon },
  { id: 'devices', label: 'Perangkat & Lainnya', icon: MonitorSmartphoneIcon },
];

function labelPeran(roleName?: string): string {
  if (roleName === 'owner') return 'Owner';
  if (roleName === 'staff') return 'Staf';
  if (!roleName) return 'Anggota';
  return roleName.charAt(0).toUpperCase() + roleName.slice(1);
}

export default function AccountSummaryTabs() {
  const [session, setSession] = useState<Session | null>(() => getSession());
  const [tab, setTab] = useState<TabId>('profile');
  const [devices, setDevices] = useState<SignedDevice[] | null>(null);
  const [memuatPerangkat, setMemuatPerangkat] = useState(true);
  const [galatPerangkat, setGalatPerangkat] = useState<string | null>(null);
  const [memproses, setMemproses] = useState<string | null>(null);

  const muatPerangkat = useCallback(async () => {
    setMemuatPerangkat(true);
    setGalatPerangkat(null);
    try {
      setDevices(await listDevices());
    } catch {
      setGalatPerangkat('Gagal memuat daftar perangkat.');
    } finally {
      setMemuatPerangkat(false);
    }
  }, []);

  useEffect(() => {
    void muatPerangkat();
  }, [muatPerangkat]);

  const keluarkanPerangkat = useCallback(
    async (id: string) => {
      setMemproses(id);
      setGalatPerangkat(null);
      try {
        await revokeDevice(id);
        await muatPerangkat();
      } catch {
        setGalatPerangkat('Gagal mengeluarkan perangkat. Coba lagi.');
      } finally {
        setMemproses(null);
      }
    },
    [muatPerangkat],
  );

  const keluarkanPerangkatLain = useCallback(async () => {
    if (!devices) return;
    const lain = devices.filter((device) => !device.current);
    if (lain.length === 0) return;
    setMemproses('semua');
    setGalatPerangkat(null);
    try {
      for (const device of lain) {
        await revokeDevice(device.id);
      }
      await muatPerangkat();
    } catch {
      setGalatPerangkat('Sebagian perangkat gagal dikeluarkan. Coba lagi.');
    } finally {
      setMemproses(null);
    }
  }, [devices, muatPerangkat]);

  const peran = labelPeran(session?.role.name);
  const nama = session?.user.name || 'Pengguna BISA';
  const namaUsaha = session?.store.name || 'Workspace Anda';
  const avatar = srcAvatarProfil(session?.user.avatar);

  const teksPerangkat = memuatPerangkat
    ? 'Memuat perangkat…'
    : devices
      ? `${devices.length} Perangkat Masuk`
      : 'Perangkat tidak tersedia';

  return (
    <>
      <section
        aria-label="Ringkasan identitas akun"
        className="flex flex-col justify-between gap-4 rounded-lg border bg-card p-4 shadow-sm sm:flex-row sm:items-center lg:p-5"
      >
        <div className="flex min-w-0 items-center gap-4">
          <div className="relative flex size-16 shrink-0 items-center justify-center rounded-md border bg-muted/40 p-1.5">
            <img
              alt="Avatar profil akun"
              className="size-full rounded-sm object-cover"
              height={80}
              src={avatar}
              width={80}
            />
            <span
              className="absolute -right-1 -bottom-1 flex size-5 items-center justify-center rounded-full border-2 border-card bg-blue-600 text-white shadow-sm"
              title="Akun Terverifikasi"
            >
              <BadgeCheckIcon aria-hidden="true" className="size-3" />
            </span>
          </div>
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-title text-lg font-semibold text-foreground">
                {nama}
              </h2>
              <span className="rounded-full bg-blue-50 px-2 py-0.5 font-label text-xs text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                {peran}
              </span>
            </div>
            <span className="truncate font-sans text-sm text-muted-foreground">
              {namaUsaha}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 rounded-sm border bg-muted/40 px-3 py-1.5">
            <MonitorSmartphoneIcon
              aria-hidden="true"
              className="size-4 text-blue-600"
            />
            <span className="font-label text-xs tabular-nums text-foreground">
              {teksPerangkat}
            </span>
          </div>
          <div className="inline-flex items-center gap-2 rounded-sm bg-emerald-50 px-3 py-1.5 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
            <ShieldCheckIcon aria-hidden="true" className="size-4" />
            <span className="font-label text-xs">
              {peran === 'Owner' ? 'PIN Owner Aktif' : 'Akun Aktif'}
            </span>
          </div>
        </div>
      </section>

      <div
        aria-label="Kategori pengaturan"
        className="inline-flex flex-wrap items-center gap-1 self-start rounded-md border bg-muted/40 p-1"
        role="tablist"
      >
        {tabs.map((item) => {
          const aktif = tab === item.id;
          const Icon = item.icon;
          return (
            <button
              aria-controls={`panel-${item.id}`}
              aria-selected={aktif}
              className={cn(
                'inline-flex items-center gap-2 rounded-sm px-3.5 py-2 font-label text-xs transition-colors',
                aktif
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground',
              )}
              id={`tab-btn-${item.id}`}
              key={item.id}
              onClick={() => setTab(item.id)}
              role="tab"
              type="button"
            >
              <Icon
                aria-hidden="true"
                className={cn(
                  'size-4 shrink-0',
                  aktif ? 'text-blue-600' : 'text-muted-foreground',
                )}
              />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {tab === 'profile' ? (
        <div
          aria-labelledby="tab-btn-profile"
          id="panel-profile"
          role="tabpanel"
        >
          <ProfileDetailsTab onSessionChange={setSession} session={session} />
        </div>
      ) : null}

      {tab === 'security' ? (
        <div
          aria-labelledby="tab-btn-security"
          id="panel-security"
          role="tabpanel"
        >
          <SecurityTab session={session} />
        </div>
      ) : null}

      {tab === 'devices' ? (
        <div
          aria-labelledby="tab-btn-devices"
          id="panel-devices"
          role="tabpanel"
        >
          <DevicesTab
            devices={devices}
            galat={galatPerangkat}
            memproses={memproses}
            memuat={memuatPerangkat}
            onRefresh={() => void muatPerangkat()}
            onRevoke={(id) => void keluarkanPerangkat(id)}
            onRevokeOthers={() => void keluarkanPerangkatLain()}
          />
        </div>
      ) : null}
    </>
  );
}
