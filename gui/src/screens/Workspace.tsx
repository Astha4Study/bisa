import { useMemo, useState } from 'react';
import { AppShell } from '@/components/app-shell';
import type { Screen } from '@/lib/nav';
import type { ApiSession } from '@/lib/api';
import type { PeranAktif } from '@/lib/rbac';
import { balasanAgen, ChatHome, type ModeChat, type Pesan } from './ChatHome';
import { KasirHome } from './roles/KasirWorkspace';
import { ApprovalGate } from './workspace/ApprovalGate';
import { AuditLog } from './workspace/AuditLog';
import { DesktopSync } from './workspace/DesktopSync';
import { Overview } from './workspace/Overview';
import { Policy } from './workspace/Policy';

export interface WorkspaceProps {
  role: PeranAktif;
  namaUsaha: string;
  session?: ApiSession | null;
  onLogin?: () => void;
  onLogout?: () => void;
}

interface Percakapan {
  id: string;
  judul: string;
  pesan: Pesan[];
}

const riwayatAwal: Percakapan[] = [
  {
    id: 'c-1',
    judul: 'Audit faktur jatuh tempo minggu ini',
    pesan: [
      { peran: 'user', teks: 'Audit faktur jatuh tempo minggu ini' },
      {
        peran: 'agent',
        teks: 'Ada 3 faktur jatuh tempo total Rp 4.150.000. Semua sudah ditandai untuk pengingat WhatsApp.',
      },
    ],
  },
  {
    id: 'c-2',
    judul: 'Cek anomali penjualan hari ini',
    pesan: [
      { peran: 'user', teks: 'Cek anomali penjualan hari ini' },
      {
        peran: 'agent',
        teks: 'Ditemukan diskon manual 85% pada struk #TRX-892. Struk ditahan di Approval Gate.',
      },
    ],
  },
  {
    id: 'c-3',
    judul: 'Draf PO restock daging sapi',
    pesan: [
      { peran: 'user', teks: 'Draf PO restock daging sapi' },
      {
        peran: 'agent',
        teks: 'Draf PO 20 kg daging sapi (Rp 2.400.000) sudah disusun dan menunggu PIN Owner.',
      },
    ],
  },
];

export function Workspace({
  role,
  namaUsaha,
  session = null,
  onLogin,
  onLogout,
}: WorkspaceProps) {
  const [halaman, setHalaman] = useState<Screen>('chat');
  const [percakapan, setPercakapan] = useState<Percakapan[]>(riwayatAwal);
  const [chatAktif, setChatAktif] = useState<string | null>(null);

  const pesanAktif = useMemo(
    () =>
      chatAktif
        ? (percakapan.find((c) => c.id === chatAktif)?.pesan ?? [])
        : [],
    [chatAktif, percakapan],
  );

  function kirimChat(teks: string, mode: ModeChat) {
    const balasan = balasanAgen(teks, mode);
    if (chatAktif) {
      setPercakapan((prev) =>
        prev.map((c) =>
          c.id === chatAktif
            ? {
                ...c,
                pesan: [
                  ...c.pesan,
                  { peran: 'user', teks },
                  { peran: 'agent', teks: balasan },
                ],
              }
            : c,
        ),
      );
      setHalaman('chat');
      return;
    }
    const id = `c-${Date.now()}`;
    const judul =
      teks.length > 42 ? `${teks.slice(0, 42)}…` : teks;
    setPercakapan((prev) => [
      {
        id,
        judul,
        pesan: [
          { peran: 'user', teks },
          { peran: 'agent', teks: balasan },
        ],
      },
      ...prev,
    ]);
    setChatAktif(id);
    setHalaman('chat');
  }

  function chatBaru() {
    setChatAktif(null);
    setHalaman('chat');
  }

  return (
    <AppShell
      chatAktif={chatAktif}
      halaman={halaman}
      namaUsaha={namaUsaha}
      onChatBaru={chatBaru}
      onLogin={onLogin}
      onLogout={onLogout}
      onNavigate={setHalaman}
      onPilihChat={(id) => {
        setChatAktif(id);
        setHalaman('chat');
      }}
      riwayatChat={percakapan.map((c) => ({ id: c.id, judul: c.judul }))}
      role={role}
    >
      {halaman === 'chat' ? (
        <ChatHome onKirim={kirimChat} pesan={pesanAktif} />
      ) : (
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-6">
          {role === 'guest' ? (
            <div className="rounded-md border border-blue-200 bg-blue-50 px-4 py-2 font-sans text-xs text-blue-900 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200">
              Mode tamu — Anda dapat melihat semua halaman. Tekan Masuk untuk
              terhubung ke backend dengan akun BISA Anda.
            </div>
          ) : null}
          {halaman === 'overview' ? (
            <Overview namaUsaha={namaUsaha} role={role} session={session} />
          ) : null}
          {halaman === 'kasir' ? <KasirHome /> : null}
          {halaman === 'desktop-sync' ? <DesktopSync role={role} /> : null}
          {halaman === 'approval-gate' ? <ApprovalGate role={role} /> : null}
          {halaman === 'audit-log' ? <AuditLog role={role} /> : null}
          {halaman === 'policy' ? <Policy role={role} session={session} /> : null}
        </div>
      )}
    </AppShell>
  );
}
