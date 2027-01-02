export type ApiRole = { name: string; description?: string; permissions?: string[] };
export type ApiSession = {
  token: string;
  expires_at?: string;
  user: { id: string; email: string; name: string; role: string; avatar?: string };
  store: { id: string; name: string; slug: string; type?: string; address?: string; plan?: string };
  role: ApiRole;
};

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? '';
const TOKEN_KEY = 'bisa.session.token';
const SESSION_KEY = 'bisa.session';

export async function loginRequest(email: string, password: string): Promise<ApiSession> {
  const response = await fetch(`${API_BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const payload = (await response.json().catch(() => null)) as {
    success?: boolean;
    data?: ApiSession;
    error?: { message?: string };
  } | null;
  if (!response.ok || !payload?.success || !payload.data) {
    throw new Error(payload?.error?.message ?? 'Email atau kata sandi salah.');
  }
  return payload.data;
}

export async function meRequest(): Promise<{ user: ApiSession['user']; store: ApiSession['store']; role: ApiRole }> {
  const token = getToken();
  const response = await fetch(`${API_BASE}/api/v1/auth/me`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  const payload = (await response.json().catch(() => null)) as {
    success?: boolean;
    data?: { user: ApiSession['user']; store: ApiSession['store']; role: ApiRole };
    error?: { message?: string };
  } | null;
  if (!response.ok || !payload?.success || !payload.data) {
    throw new Error(payload?.error?.message ?? 'Sesi tidak valid.');
  }
  return payload.data;
}

function saveSession(session: ApiSession) {
  localStorage.setItem(TOKEN_KEY, session.token);
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function storeSession(session: ApiSession) {
  saveSession(session);
}

export async function meWithToken(
  token: string,
): Promise<{ user: ApiSession['user']; store: ApiSession['store']; role: ApiRole }> {
  const response = await fetch(`${API_BASE}/api/v1/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const payload = (await response.json().catch(() => null)) as {
    success?: boolean;
    data?: { user: ApiSession['user']; store: ApiSession['store']; role: ApiRole };
    error?: { message?: string };
  } | null;
  if (!response.ok || !payload?.success || !payload.data) {
    throw new Error(payload?.error?.message ?? 'Sesi tidak valid.');
  }
  return payload.data;
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredSession(): ApiSession | null {
  const raw = localStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as ApiSession;
  } catch {
    return null;
  }
}

export function updateStoredSession(partial: Partial<ApiSession> & { role?: ApiRole; store?: ApiSession['store']; user?: ApiSession['user'] }) {
  const existing = getStoredSession();
  if (existing) saveSession({ ...existing, ...partial });
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(SESSION_KEY);
}

export function normaliseRole(name?: string): 'owner' | 'staff' {
  if (name === 'staff' || name === 'kasir') return 'staff';
  return 'owner';
}

export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

export type UserItem = {
  id: string;
  name: string;
  email: string;
  role: string;
  is_active: boolean;
  avatar?: string;
};

export type UpdateUserInput = {
  name: string;
  email: string;
  password?: string;
  avatar?: string;
};

export type DeviceItem = {
  id: string;
  device_name: string;
  device_type: string;
  user_agent?: string;
  ip_address?: string;
  created_at?: string;
  last_seen_at?: string;
  expires_at?: string;
  current?: boolean;
};

export type InvitationItem = {
  id: string;
  email: string;
  permissions: string[];
  expires_at: string;
  link?: string;
  email_sent?: boolean;
  email_error?: string;
};

export type JoinRequest = {
  id: string;
  user_id: string;
  invite_id: string;
  name: string;
  email: string;
  status: 'pending' | 'approved' | 'rejected';
  requested_at: string;
};

async function authedRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (response.status === 204) return undefined as T;
  const payload = (await response.json().catch(() => null)) as {
    success?: boolean;
    data?: T;
    error?: { message?: string };
  } | null;
  if (!response.ok || !payload?.success) {
    throw new Error(payload?.error?.message ?? 'Permintaan gagal.');
  }
  return payload.data as T;
}

export async function logoutRequest(): Promise<void> {
  try {
    await authedRequest<void>('/api/v1/auth/logout', { method: 'POST' });
  } finally {
    clearSession();
  }
}

export async function listUsersRequest(): Promise<UserItem[]> {
  return authedRequest<UserItem[]>('/api/v1/users');
}

export async function updateUserRequest(
  id: string,
  input: UpdateUserInput,
): Promise<UserItem> {
  return authedRequest<UserItem>(`/api/v1/users/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export async function deleteUserRequest(id: string): Promise<void> {
  await authedRequest<void>(`/api/v1/users/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function updateStoreProfileRequest(input: {
  name: string;
  type: string;
  address: string;
}): Promise<ApiSession['store']> {
  return authedRequest<ApiSession['store']>('/api/v1/store', {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export async function listInvitationsRequest(): Promise<InvitationItem[]> {
  return authedRequest<InvitationItem[]>('/api/v1/invitations');
}

export type WorkspaceMember = {
  id: string;
  name: string;
  role: string;
  is_active: boolean;
  is_self: boolean;
};

export async function listMembersRequest(): Promise<WorkspaceMember[]> {
  return authedRequest<WorkspaceMember[]>('/api/v1/members');
}

export async function listJoinRequestsRequest(): Promise<JoinRequest[]> {
  return authedRequest<JoinRequest[]>('/api/v1/invitations/join-requests');
}

export async function reviewJoinRequestRequest(
  id: string,
  decision: 'approve' | 'reject',
): Promise<JoinRequest> {
  return authedRequest<JoinRequest>(
    `/api/v1/invitations/join-requests/${encodeURIComponent(id)}/${decision}`,
    { method: 'POST' },
  );
}

export async function createInvitationRequest(email: string, permissions: string[]): Promise<InvitationItem> {
  return authedRequest<InvitationItem>('/api/v1/invitations', {
    method: 'POST',
    body: JSON.stringify({ email, permissions }),
  });
}

export async function registerDeviceRequest(
  name: string,
  type: 'desktop' | 'web' = 'desktop',
): Promise<void> {
  await authedRequest<void>('/api/v1/devices', {
    method: 'POST',
    body: JSON.stringify({ name, type }),
  });
}

export async function listDevicesRequest(): Promise<DeviceItem[]> {
  return authedRequest<DeviceItem[]>('/api/v1/devices');
}

export async function revokeDeviceRequest(id: string): Promise<void> {
  await authedRequest<void>(`/api/v1/devices/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export interface DesktopSourcePayload {
  id: string;
  folder: string;
  file_name: string;
  file_path: string;
  kind: string;
  schema: string;
  rows: number;
  enabled: boolean;
}

export interface DesktopSourceItem extends DesktopSourcePayload {
  updated_at: string;
}

export interface DesktopLogPayload {
  source: string;
  folder: string;
  change: string;
  detail: string;
  status: 'Berhasil' | 'Menunggu Gate' | 'Gagal';
  duration_ms: number;
  size_bytes: number;
}

export interface DesktopLogItem extends DesktopLogPayload {
  id: string;
  created_at: string;
}

export async function listDesktopSourcesRequest(): Promise<DesktopSourceItem[]> {
  return authedRequest<DesktopSourceItem[]>('/api/v1/desktop/sources');
}

export async function listDesktopLogsRequest(): Promise<DesktopLogItem[]> {
  return authedRequest<DesktopLogItem[]>('/api/v1/desktop/logs');
}

export async function syncDesktopSourcesRequest(
  sources: DesktopSourcePayload[],
): Promise<void> {
  await authedRequest<void>('/api/v1/desktop/sources', {
    method: 'POST',
    body: JSON.stringify({ sources }),
  });
}

export async function syncDesktopLogsRequest(
  logs: DesktopLogPayload[],
): Promise<void> {
  await authedRequest<void>('/api/v1/desktop/logs', {
    method: 'POST',
    body: JSON.stringify({ logs }),
  });
}

export async function deleteDesktopSourceRequest(id: string): Promise<void> {
  await authedRequest<void>(
    `/api/v1/desktop/sources/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
  );
}

export type OverviewRange = '7d' | 'month';

export interface OverviewTotals {
  requests: number;
  tokens_in: number;
  tokens_out: number;
  tokens_total: number;
  cost_idr: number;
}

export interface OverviewSummary {
  requests: number;
  errors: number;
  unpriced_requests?: number;
  tokens_in: number;
  tokens_out: number;
  tokens_total: number;
  cost_idr: number;
  avg_requests_per_day: number;
  avg_cost_per_day: number;
  previous: OverviewTotals;
}

export interface OverviewDaily {
  date: string;
  requests: number;
  errors: number;
  tokens_in: number;
  tokens_out: number;
  tokens_total: number;
  cost_idr: number;
}

export interface OverviewBreakdown {
  model: string;
  requests: number;
  unpriced_requests?: number;
  tokens_in: number;
  tokens_out: number;
  tokens_total: number;
  cost_idr: number;
}

export interface OverviewDesktop {
  sources_total: number;
  sources_active: number;
  rows_total: number;
  last_sync_at: string | null;
}

export interface OverviewActivity {
  id: string;
  type: string;
  title: string;
  detail: string;
  status: string;
  created_at: string;
}

export interface OverviewData {
  range: OverviewRange;
  timezone: string;
  generated_at: string;
  summary: OverviewSummary;
  daily: OverviewDaily[];
  breakdown: OverviewBreakdown[];
  desktop: OverviewDesktop;
  recent_activity: OverviewActivity[];
}

export async function overviewRequest(
  range: OverviewRange = '7d',
): Promise<OverviewData> {
  return authedRequest<OverviewData>(`/api/v1/overview?range=${range}`);
}

export interface ChatModelOption {
  models: string[];
  default: string;
}

export async function chatModelsRequest(): Promise<ChatModelOption> {
  return authedRequest<ChatModelOption>('/api/v1/chat/models');
}

export interface ChatConversationItem {
  id: string;
  title: string;
  created_at?: string;
  updated_at?: string;
}

export interface ChatMessageItem {
  id?: string;
  role: string;
  content: string;
  feedback?: string;
  metadata?: string;
  created_at?: string;
}

const SERVER_CONV_KEY = 'bisa.server.conversations';

function kunciIdPercakapanServer(): string {
  const userId = getStoredSession()?.user?.id;
  return userId ? `${SERVER_CONV_KEY}.${userId}` : SERVER_CONV_KEY;
}

function bacaIdPercakapanServer(): string[] {
  try {
    const raw = localStorage.getItem(kunciIdPercakapanServer());
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

// Menyimpan daftar id percakapan yang benar-benar ada di server agar klien
// tidak memanggil endpoint server dengan id percakapan lokal (Tauri/localStorage).
export function simpanIdPercakapanServer(ids: string[]) {
  try {
    localStorage.setItem(kunciIdPercakapanServer(), JSON.stringify(Array.from(new Set(ids.map(String)))));
  } catch {
    // abaikan
  }
}

export function ingatIdPercakapanServer(id: string) {
  const ids = bacaIdPercakapanServer();
  if (!ids.includes(String(id))) simpanIdPercakapanServer([String(id), ...ids]);
}

export function idPercakapanAdaDiServer(id: string): boolean {
  return bacaIdPercakapanServer().includes(String(id));
}

export function lupakanIdPercakapanServer(id: string) {
  simpanIdPercakapanServer(bacaIdPercakapanServer().filter((x) => x !== String(id)));
}

export async function listConversationsRequest(): Promise<ChatConversationItem[]> {
  return authedRequest<ChatConversationItem[]>('/api/v1/chat/conversations');
}

export async function createConversationRequest(title: string): Promise<ChatConversationItem> {
  return authedRequest<ChatConversationItem>('/api/v1/chat/conversations', {
    method: 'POST',
    body: JSON.stringify({ title }),
  });
}

export async function deleteConversationRequest(id: string): Promise<void> {
  await authedRequest<void>(`/api/v1/chat/conversations/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function listChatMessagesRequest(id: string): Promise<ChatMessageItem[]> {
  return authedRequest<ChatMessageItem[]>(
    `/api/v1/chat/conversations/${encodeURIComponent(id)}/messages`,
  );
}

export async function saveChatMessageRequest(
  id: string,
  role: string,
  content: string,
  metadata = '',
): Promise<ChatMessageItem> {
  return authedRequest<ChatMessageItem>(
    `/api/v1/chat/conversations/${encodeURIComponent(id)}/messages`,
    {
      method: 'POST',
      body: JSON.stringify({ role, content, metadata }),
    },
  );
}

export async function saveChatFeedbackRequest(
  id: string,
  content: string,
  feedback: string,
): Promise<void> {
  await authedRequest<void>(
    `/api/v1/chat/conversations/${encodeURIComponent(id)}/feedback`,
    {
      method: 'POST',
      body: JSON.stringify({ content, feedback }),
    },
  );
}

export interface ChatResponse {
  reply: string;
  model: string;
  thinking?: string[];
  sub_agents?: { name: string; result: string }[];
}

export async function chatRequest(
  messages: { role: 'user' | 'assistant' | 'system'; content: string }[],
  model?: string,
  mode: 'chat' | 'agen' = 'agen',
): Promise<ChatResponse> {
  const session = getStoredSession();
  return authedRequest<ChatResponse>('/api/v1/chat', {
    method: 'POST',
    body: JSON.stringify({
      messages,
      model,
      mode,
      store_id: session?.store?.id ?? '',
      store_name: session?.store?.name ?? '',
    }),
  });
}

export type ChatPlanTask = {
  id: string;
  agent: string;
  tujuan: string;
  tools?: string[];
  depends_on?: string[];
};

export type ChatStreamEvent =
  | { type: 'delta'; content: string }
  | { type: 'intent'; intent: string }
  | { type: 'plan'; tasks: ChatPlanTask[] }
  | { type: 'thinking'; steps: string[] }
  | { type: 'status'; stage: string; status: string }
  | {
      type: 'agent_status';
      id: string;
      agent: string;
      tool?: string;
      tujuan?: string;
      status: string;
      hasil?: string;
    }
  | {
      type: 'done';
      content: string;
      model?: string;
      intent?: string;
      needs_approval?: boolean;
      action_label?: string;
      whatsapp?: import("@/components/WhatsAppCard").WhatsAppPayload;
      tools_called?: string[];
      context_tokens?: number;
      context_limit?: number;
    }
  | { type: 'error'; message: string }
  | { type: 'sub_agents'; sub_agents: { name: string; result: string }[] };

export interface ChatSourceFile {
  name: string;
  content_base64: string;
}

export async function chatStreamRequest(
  messages: { role: 'user' | 'assistant' | 'system'; content: string }[],
  options: {
    model?: string;
    mode?: 'chat' | 'agen';
    onEvent: (event: ChatStreamEvent) => void;
    signal?: AbortSignal;
    folders?: string[];
    files?: ChatSourceFile[];
  },
): Promise<void> {
  const token = getToken();
  const headers = new Headers({ 'Content-Type': 'application/json' });
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const response = await fetch(`${API_BASE}/api/v1/chat/stream`, {
    method: 'POST',
    headers,
    signal: options.signal,
    body: JSON.stringify({
      messages,
      model: options.model,
      mode: options.mode ?? 'agen',
      store_id: getStoredSession()?.store?.id ?? '',
      store_name: getStoredSession()?.store?.name ?? '',
      folders: options.folders ?? [],
      files: options.files ?? [],
    }),
  });
  if (!response.ok || !response.body) {
    const payload = (await response.json().catch(() => null)) as {
      error?: { message?: string };
    } | null;
    throw new Error(payload?.error?.message ?? 'Streaming gagal dimulai.');
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let idx = buffer.indexOf('\n\n');
    while (idx >= 0) {
      const block = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 2);
      for (const line of block.split('\n')) {
        if (!line.startsWith('data:')) continue;
        const raw = line.slice(5).trim();
        if (!raw) continue;
        try {
          options.onEvent(JSON.parse(raw) as ChatStreamEvent);
        } catch {
          // abaikan chunk rusak
        }
      }
      idx = buffer.indexOf('\n\n');
    }
  }
}
