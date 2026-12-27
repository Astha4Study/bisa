export type ApiRole = { name: string; description?: string; permissions?: string[] };
export type ApiSession = {
  token: string;
  expires_at?: string;
  user: { id: string; email: string; name: string; role: string };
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

export function normaliseRole(name?: string): 'admin' | 'owner' | 'staff' {
  if (name === 'admin' || name === 'owner' || name === 'staff') return name;
  if (name === 'kasir') return 'staff';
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

export async function listInvitationsRequest(): Promise<InvitationItem[]> {
  return authedRequest<InvitationItem[]>('/api/v1/invitations');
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

