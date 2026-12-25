import { useState } from 'react';
import { LoginScreen } from '@/screens/LoginScreen';
import { SelectRoleScreen } from '@/screens/SelectRoleScreen';
import { Workspace } from '@/screens/Workspace';
import type { RoleSetupInput } from '@/lib/auth';
import type { Role } from '@/lib/rbac';

type Tahap = 'login' | 'select-role' | 'workspace';

export function App() {
  const [tahap, setTahap] = useState<Tahap>('login');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('owner');
  const [namaUsaha, setNamaUsaha] = useState('Warung Bakso Berkah');

  function handleLogin(nextEmail: string) {
    setEmail(nextEmail);
    setTahap('select-role');
  }

  function handleRole(next: Role, data: RoleSetupInput) {
    setRole(next);
    if (data.namaUsaha) setNamaUsaha(data.namaUsaha);
    setTahap('workspace');
  }

  if (tahap === 'login') {
    return <LoginScreen onSuccess={handleLogin} />;
  }

  if (tahap === 'select-role') {
    return <SelectRoleScreen email={email} onSuccess={handleRole} />;
  }

  return <Workspace namaUsaha={namaUsaha} role={role} />;
}
