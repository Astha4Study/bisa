import { useEffect, useState } from 'react';
import { AppShell } from '@/components/app-shell';
import type { Screen } from '@/lib/nav';
import {
  deleteConversationRequest,
  idPercakapanAdaDiServer,
  isTauriRuntime,
  listConversationsRequest,
  lupakanIdPercakapanServer,
  simpanIdPercakapanServer,
  type ApiSession,
} from '@/lib/api';
import { migrasiRiwayatLokalKeServer } from '@/lib/chat-migration';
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
  onStoreUpdated?: (store: ApiSession['store']) => void;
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

async function muatPercakapan(session?: ApiSession | null): Promise<ConvRow[]> {
  if (session) {
    try {
      await migrasiRiwayatLokalKeServer();
      const rows = await listConversationsRequest();
      const hasil = rows.map((r) => ({ id: r.id, title: r.title }));
      simpanIdPercakapanServer(hasil.map((r) => String(r.id)));
      return hasil;
    } catch {
      // server tidak tersedia; daftar lokal dipakai, jadi id server lama tidak berlaku
      simpanIdPercakapanServer([]);
    }
  }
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
  onStoreUpdated,
}: WorkspaceProps) {
  const [halaman, setHalaman] = useState<Screen>('chat');
  const [percakapan, setPercakapan] = useState<Percakapan[]>([]);
  const [chatAktif, setChatAktif] = useState<string | null>(null);
  const [resetChatToken, setResetChatToken] = useState(0);
  const userId = session?.user?.id ?? null;
  const storeId = session?.store?.id ?? null;

  useEffect(() => {
    setChatAktif(null);
    setResetChatToken((t) => t + 1);
  }, [userId, storeId]);

  useEffect(() => {
    void muatPercakapan(session).then((rows) => {
      setPercakapan(rows.map((r) => ({ id: String(r.id), judul: r.title })));
    });
  }, [session]);

  async function hapusChat(id: string) {
    let terhapusDiServer = false;
    if (session && idPercakapanAdaDiServer(id)) {
      try {
        await deleteConversationRequest(id);
        lupakanIdPercakapanServer(id);
        terhapusDiServer = true;
      } catch {
        // fallback lokal
      }
    }
    if (!terhapusDiServer) {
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
    }
    setPercakapan((prev) => prev.filter((p) => p.id !== id));
    if (chatAktif === id) {
      setChatAktif(null);
      setResetChatToken((t) => t + 1);
    }
  }

  function percakapanBaru(id: string, title: string) {
    setChatAktif(String(id));
    setPercakapan((prev) => [{ id: String(id), judul: title }, ...prev.filter((p) => p.id !== String(id))]);
  }

  function kirimChat() {
    setHalaman('chat');
  }

  function chatBaru() {
    setChatAktif(null);
    setHalaman('chat');
    setResetChatToken((token) => token + 1);
  }

  function bukaHalaman(next: Screen) {
    if (role === 'guest' && next !== 'chat') return;
    if (role === 'staff' && next === 'overview') return;
    setHalaman(next);
  }

  const halamanAktif: Screen =
    role === 'guest'
      ? 'chat'
      : role === 'staff' && halaman === 'overview'
        ? 'chat'
        : halaman;

  return (
    <AppShell
      avatarPengguna={session?.user.avatar}
      chatAktif={chatAktif}
      emailPengguna={session?.user.email}
      halaman={halamanAktif}
      namaPengguna={session?.user.name}
      namaUsaha={namaUsaha}
      onChatBaru={chatBaru}
      onHapusChat={(id) => void hapusChat(id)}
      onLogin={onLogin}
      onLogout={onLogout}
      onNavigate={bukaHalaman}
      onPilihChat={(id) => {
        setChatAktif(id);
        setHalaman('chat');
        setResetChatToken((token) => token + 1);
      }}
      riwayatChat={percakapan.map((c) => ({ id: c.id, judul: c.judul }))}
      role={role}
    >
      {halamanAktif === 'chat' ? (
        <ChatHome
          conversationId={chatAktif}
          guest={role === 'guest'}
          onConversationCreated={percakapanBaru}
          onKirim={kirimChat}
          onLogin={onLogin}
          resetToken={resetChatToken}
          session={session}
        />
      ) : halamanAktif === 'desktop-sync' ? (
        <DesktopSync role={role} />
      ) : (
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 sm:py-6">
          {halamanAktif === 'overview' ? (
            <Overview namaUsaha={namaUsaha} onNavigate={bukaHalaman} role={role} session={session} />
          ) : null}
          {halamanAktif === 'approval-gate' ? <ApprovalGate role={role} /> : null}
          {halamanAktif === 'audit-log' ? <AuditLog role={role} /> : null}
          {halamanAktif === 'policy' ? (
            <Policy
              onLogout={onLogout}
              onStoreUpdated={onStoreUpdated}
              role={role}
              session={session}
            />
          ) : null}
        </div>
      )}
    </AppShell>
  );
}
