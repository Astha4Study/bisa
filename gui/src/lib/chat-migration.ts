import {
  createConversationRequest,
  deleteConversationRequest,
  getToken,
  ingatIdPercakapanServer,
  isTauriRuntime,
  saveChatFeedbackRequest,
  saveChatMessageRequest,
} from '@/lib/api';

interface PercakapanLokal {
  id: string | number;
  title: string;
}

interface PesanLokal {
  role: string;
  content: string;
  feedback?: string;
  metadata?: string;
}

interface SumberLokal {
  title: string;
  messages: PesanLokal[];
  hapus: () => Promise<void>;
}

const CONV_KEY = 'bisa.conversations';

function chatKey(id: string) {
  return `bisa.chat.${id}`;
}

function bacaPercakapanLocalStorage(): PercakapanLokal[] {
  try {
    const raw = localStorage.getItem(CONV_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? (parsed as PercakapanLokal[]) : [];
  } catch {
    return [];
  }
}

async function daftarLokal(): Promise<SumberLokal[]> {
  const hasil: SumberLokal[] = [];
  const idTauri = new Set<string>();
  if (isTauriRuntime()) {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      const rows = await invoke<PercakapanLokal[]>('list_conversations');
      for (const row of Array.isArray(rows) ? rows : []) {
        const id = String(row.id);
        idTauri.add(id);
        try {
          const pesan = await invoke<PesanLokal[]>('list_chat_messages', {
            conversationId: Number(row.id),
          });
          hasil.push({
            title: row.title,
            messages: Array.isArray(pesan) ? pesan : [],
            hapus: async () => {
              try {
                const { invoke: hapus } = await import('@tauri-apps/api/core');
                await hapus('delete_conversation', { id: Number(row.id) });
              } catch {
                // abaikan
              }
            },
          });
        } catch {
          // lewati percakapan yang gagal dibaca
        }
      }
    } catch {
      // lanjut ke localStorage
    }
  }

  for (const row of bacaPercakapanLocalStorage()) {
    const id = String(row.id);
    if (idTauri.has(id)) continue;
    let pesan: PesanLokal[] = [];
    try {
      const raw = localStorage.getItem(chatKey(id));
      if (raw) pesan = JSON.parse(raw) as PesanLokal[];
    } catch {
      pesan = [];
    }
    hasil.push({
      title: row.title,
      messages: pesan,
      hapus: async () => {
        try {
          localStorage.removeItem(chatKey(id));
          const sisa = bacaPercakapanLocalStorage().filter((r) => String(r.id) !== id);
          localStorage.setItem(CONV_KEY, JSON.stringify(sisa));
        } catch {
          // abaikan
        }
      },
    });
  }
  return hasil;
}

/**
 * Memindahkan riwayat chat lokal (SQLite Tauri / localStorage) ke akun yang
 * sedang login di server, lalu menghapus salinan lokal agar tidak terbaca
 * sebagai riwayat anonim atau milik akun lain di perangkat yang sama.
 */
export async function migrasiRiwayatLokalKeServer(): Promise<void> {
  if (!getToken()) return;
  const daftar = await daftarLokal();
  for (const item of daftar) {
    const pesan = item.messages.filter(
      (m) =>
        (m.role === 'user' || m.role === 'assistant') &&
        typeof m.content === 'string' &&
        m.content.trim() !== '',
    );
    if (pesan.length === 0) {
      await item.hapus();
      continue;
    }
    let convId: string | null = null;
    try {
      const conv = await createConversationRequest(
        (item.title?.trim() || 'Percakapan lama').slice(0, 255),
      );
      convId = conv.id;
      for (const m of pesan) {
        const metadata = (m.metadata ?? '').length <= 20000 ? (m.metadata ?? '') : '';
        await saveChatMessageRequest(convId, m.role, m.content, metadata);
        if (
          m.role === 'assistant' &&
          (m.feedback === 'like' || m.feedback === 'dislike')
        ) {
          await saveChatFeedbackRequest(convId, m.content, m.feedback).catch(
            () => undefined,
          );
        }
      }
      ingatIdPercakapanServer(convId);
      await item.hapus();
    } catch {
      // server gagal; bersihkan percakapan setengah jadi dan sisakan riwayat lokal
      if (convId) await deleteConversationRequest(convId).catch(() => undefined);
      return;
    }
  }
}
