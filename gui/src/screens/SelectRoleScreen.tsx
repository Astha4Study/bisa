import { ArrowLeftIcon, CogIcon, ShieldCheckIcon, StoreIcon } from 'lucide-react';
import { useState } from 'react';
import selectRoleIllustration from '@/assets/illustration/select-role-illustration.png';
import { Logo } from '@/components/logo';
import { ButtonPrimary, ButtonSecondary } from '@/components/pixel-button';
import { Input } from '@/components/ui/input';
import { SelectBasic } from '@/components/ui/select-basic';
import {
  type PosisiTugas,
  type RoleSetupInput,
  validateRoleSetup,
} from '@/lib/auth';
import type { Role } from '@/lib/rbac';
import { cn } from '@/lib/utils';

interface SelectRoleScreenProps {
  email: string;
  onSuccess: (role: Role, data: RoleSetupInput) => void;
}

const peran: {
  id: Role;
  title: string;
  desc: string;
  icon: typeof StoreIcon;
}[] = [
  {
    id: 'admin',
    title: 'Admin',
    desc: 'UMKM Mandiri — pengelola teknis.',
    icon: CogIcon,
  },
  {
    id: 'owner',
    title: 'Owner',
    desc: 'Pemilik usaha — otoritas PIN.',
    icon: ShieldCheckIcon,
  },
  {
    id: 'staff',
    title: 'Staff',
    desc: 'Operator harian — kasir atau petugas gudang.',
    icon: StoreIcon,
  },
];

export function SelectRoleScreen({ email, onSuccess }: SelectRoleScreenProps) {
  const [role, setRole] = useState<Role | null>(null);
  const [namaUsaha, setNamaUsaha] = useState('');
  const [pin, setPin] = useState('');
  const [kodeWorkspace, setKodeWorkspace] = useState('');
  const [posisi, setPosisi] = useState<PosisiTugas | ''>('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!role) return;
    const hasil = validateRoleSetup(role, {
      namaUsaha,
      pin,
      kodeWorkspace,
      posisi,
    });
    setErrors(hasil);
    if (Object.keys(hasil).length > 0) return;

    onSuccess(role, {
      namaUsaha: role === 'staff' ? undefined : namaUsaha.trim(),
      pin: role === 'staff' ? undefined : pin,
      posisi: role === 'staff' ? posisi : undefined,
    });
  }

  return (
    <div className="bg-grid relative flex min-h-screen items-center justify-center p-6">
      <div className="absolute top-6 right-8">
        <Logo className="h-8" />
      </div>

      <div className="grid w-full max-w-5xl overflow-hidden rounded-xl border bg-card shadow-sm md:grid-cols-[1fr_1.1fr]">
        <div className="relative hidden flex-col justify-between bg-muted/40 p-8 md:flex">
          <div className="flex flex-col gap-2">
            <span className="font-label text-xs text-muted-foreground">
              Login sebagai {email}
            </span>
            <p className="font-title text-2xl font-semibold tracking-tight text-foreground">
              Pilih peran &amp; pairing perangkat.
            </p>
            <p className="font-sans text-sm text-muted-foreground">
              Peran menentukan akses Approval Gate, policy layers, dan
              pengelolaan sumber data lokal.
            </p>
          </div>
          <div className="flex min-h-0 flex-1 items-end justify-center">
            <img
              alt="Ilustrasi pixel tiga peran BISA"
              className="pixelated max-h-full max-w-full object-contain"
              src={selectRoleIllustration}
            />
          </div>
        </div>

        <form className="flex flex-col gap-5 p-8" noValidate onSubmit={handleSubmit}>
          <div className="flex flex-col gap-1">
            <h1 className="font-title text-2xl font-semibold tracking-tight text-foreground">
              Pilih Peran
            </h1>
            <p className="font-sans text-sm text-muted-foreground">
              {email}
            </p>
          </div>

          <fieldset className="flex flex-col gap-2">
            <legend className="font-label mb-1 text-xs text-muted-foreground">
              Peran untuk perangkat ini
            </legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {peran.map((p) => {
                const Icon = p.icon;
                const aktif = role === p.id;
                return (
                  <button
                    aria-pressed={aktif}
                    className={cn(
                      'flex flex-col items-start gap-1 rounded-lg border-2 px-3 py-3 text-left transition',
                      aktif
                        ? 'border-blue-600 bg-blue-50 dark:border-blue-400 dark:bg-blue-950/40'
                        : 'border-border bg-card hover:border-muted-foreground/40 hover:bg-muted/40',
                    )}
                    key={p.id}
                    onClick={() => {
                      setRole(p.id);
                      setErrors({});
                    }}
                    type="button"
                  >
                    <Icon className="size-4 text-muted-foreground" />
                    <span className="font-title text-sm font-semibold text-foreground">
                      {p.title}
                    </span>
                    <span className="font-sans text-xs text-muted-foreground">
                      {p.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {role === 'staff' ? (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label
                  className="font-label text-xs text-muted-foreground"
                  htmlFor="kode-workspace"
                >
                  Kode Workspace Owner
                </label>
                <Input
                  id="kode-workspace"
                  onChange={(e) => setKodeWorkspace(e.target.value)}
                  placeholder="mis. BISA-01"
                  value={kodeWorkspace}
                />
                {errors.kodeWorkspace ? (
                  <span className="font-sans text-xs text-red-600 dark:text-red-400">
                    {errors.kodeWorkspace}
                  </span>
                ) : null}
              </div>
              <div className="flex flex-col gap-1.5">
                <label
                  className="font-label text-xs text-muted-foreground"
                  htmlFor="posisi-tugas"
                >
                  Posisi Tugas
                </label>
                <SelectBasic
                  id="posisi-tugas"
                  onChange={(e) =>
                    setPosisi(e.target.value as PosisiTugas | '')
                  }
                  value={posisi}
                >
                  <option value="">Pilih posisi…</option>
                  <option value="Kasir Shift">Kasir Shift</option>
                  <option value="Admin Gudang">Admin Gudang</option>
                </SelectBasic>
                {errors.posisi ? (
                  <span className="font-sans text-xs text-red-600 dark:text-red-400">
                    {errors.posisi}
                  </span>
                ) : null}
              </div>
            </div>
          ) : null}

          {role === 'admin' || role === 'owner' ? (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label
                  className="font-label text-xs text-muted-foreground"
                  htmlFor="nama-usaha"
                >
                  Nama Usaha
                </label>
                <Input
                  id="nama-usaha"
                  onChange={(e) => setNamaUsaha(e.target.value)}
                  placeholder="mis. Warung Bakso Berkah"
                  value={namaUsaha}
                />
                {errors.namaUsaha ? (
                  <span className="font-sans text-xs text-red-600 dark:text-red-400">
                    {errors.namaUsaha}
                  </span>
                ) : null}
              </div>
              <div className="flex flex-col gap-1.5">
                <label
                  className="font-label text-xs text-muted-foreground"
                  htmlFor="pin-approval"
                >
                  PIN Approval Owner
                </label>
                <Input
                  id="pin-approval"
                  inputMode="numeric"
                  maxLength={4}
                  onChange={(e) =>
                    setPin(e.target.value.replace(/\D/g, '').slice(0, 4))
                  }
                  placeholder="4 digit angka"
                  value={pin}
                />
                {errors.pin ? (
                  <span className="font-sans text-xs text-red-600 dark:text-red-400">
                    {errors.pin}
                  </span>
                ) : null}
              </div>
            </div>
          ) : null}

          <div className="flex items-center justify-between gap-3">
            <ButtonSecondary type="button">
              <ArrowLeftIcon className="size-4" />
              Kembali
            </ButtonSecondary>
            <ButtonPrimary disabled={!role} type="submit">
              Lanjut
            </ButtonPrimary>
          </div>
        </form>
      </div>
    </div>
  );
}
