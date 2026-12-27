import { useEffect, useState } from 'react';
import { AppShell } from '@/components/app-shell';
import type { Screen } from '@/lib/nav';
import { isTauriRuntime, type ApiSession } from '@/lib/api';
import type { PeranAktif } from '@/lib/rbac';
import { ChatHome } from './ChatHome';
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
}

const CONV_KEY = 'bisa.conversations';

interface ConvRow {
  id: number | string;
  title: string;
}

async function muatPercakapan(): Promise<ConvRow[]> {
  try {
    if (isTauriRuntime()) {
      const { invoke } = await import('@tauri-apps/api/core');
      const rows = await invoke<ConvRow[]>('list_conversations');
      return rows.map((r) => ({ id: r.id, title: r.title }));
    }
  } catch {
    // fallback
  }
  try {
    const raw = localStorage.getItem(CONV_KEY);
    if (raw) return JSON.parse(raw) as ConvRow[];
  } catch {
    // abaikan
  }
  return [];
}

export function Workspace({
  role,
  namaUsaha,
  session = null,
  onLogin,
  onLogout,
}: WorkspaceProps) {
  const [halaman, setHalaman] = useState<Screen>('chat');
  const [percakapan, setPercakapan] = useState<Percakapan[]>([]);
  const [chatAktif, setChatAktif] = useState<string | null>(null);
  const [resetChatToken, setResetChatToken] = useState(0);

  useEffect(() => {
    void muatPercakapan().then((rows) => {
      setPercakapan(rows.map((r) => ({ id: String(r.id), judul: r.title })));
    });
  }, []);

  async function hapusChat(id: string) {
    try {
      if (isTauriRuntime()) {
        const { invoke } = await import('@tauri-apps/api/core');
        await invoke('delete_conversation', { id: Number(id) });
      } else {
        const rows = JSON.parse(localStorage.getItem(CONV_KEY) ?? '[]') as ConvRow[];
        localStorage.setItem(CONV_KEY, JSON.stringify(rows.filter((r) => String(r.id) !== id)));
      }
    } catch {
      // abaikan
    }
    setPercakapan((prev) => prev.filter((p) => p.id !== id));
    if (chatAktif === id) {
      setChatAktif(null);
      setResetChatToken((t) => t + 1);
    }
  }

  function percakapanBaru(id: number, title: string) {
    setChatAktif(String(id));
    setPercakapan((prev) => [{ id: String(id), judul: title }, ...prev.filter((p) => p.id !== String(id))]);
  }

  function kirimChat(teks: string) {
    setHalaman('chat');
    if (chatAktif) return;
    const id = `c-${Date.now()}`;
    const judul =
      teks.length > 42 ? `${teks.slice(0, 42)}…` : teks;
    setPercakapan((prev) => [{ id, judul }, ...prev]);
    setChatAktif(id);
  }

  function chatBaru() {
    setChatAktif(null);
    setHalaman('chat');
    setResetChatToken((token) => token + 1);
  }

  return (
    <AppShell
      chatAktif={chatAktif}
      emailPengguna={session?.user.email}
      halaman={halaman}
      namaPengguna={session?.user.name}
      namaUsaha={namaUsaha}
      onChatBaru={chatBaru}
      onHapusChat={(id) => void hapusChat(id)}
      onLogin={onLogin}
      onLogout={onLogout}
      onNavigate={setHalaman}
      onPilihChat={(id) => {
        setChatAktif(id);
        setHalaman('chat');
        setResetChatToken((token) => token + 1);
      }}
      riwayatChat={percakapan.map((c) => ({ id: c.id, judul: c.judul }))}
      role={role}
    >
      {halaman === 'chat' ? (
        <ChatHome conversationId={chatAktif} onConversationCreated={percakapanBaru} onKirim={kirimChat} resetToken={resetChatToken} />
      ) : (
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 sm:py-6">
          {role === 'guest' ? (
            <div className="rounded-md border border-blue-200 bg-blue-50 px-4 py-2 font-sans text-xs text-blue-900 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200">
              Mode tamu — Anda dapat melihat semua halaman. Tekan Masuk untuk
              terhubung ke backend dengan akun BISA Anda.
            </div>
          ) : null}
          {halaman === 'overview' ? (
            <Overview namaUsaha={namaUsaha} role={role} session={session} />
          ) : null}
          {halaman === 'desktop-sync' ? <DesktopSync role={role} /> : null}
          {halaman === 'approval-gate' ? <ApprovalGate role={role} /> : null}
          {halaman === 'audit-log' ? <AuditLog role={role} /> : null}
          {halaman === 'policy' ? <Policy role={role} session={session} /> : null}
        </div>
      )}
    </AppShell>
  );
}
