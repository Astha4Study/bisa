// Client-side auth helpers for the BISA HTTP API.
//
// The bearer token is opaque and stored in localStorage so a refresh keeps the
// user inside the workspace. Everything else is derived from the API response.

export type RegisterDraft = {
  name: string;
  email: string;
  password: string;
};

export type Session = {
  token: string;
  expires_at: string;
  user: {
    id: string;
    email: string;
    name: string;
    avatar?: string;
    role: string;
    is_active: boolean;
    created_at: string;
    updated_at: string;
  };
  store: {
    id: string;
    name: string;
    slug: string;
    type?: string;
    address?: string;
    plan: string;
  };
  role: {
    id: string;
    name: string;
    description: string;
    is_system: boolean;
    permissions: string[];
  };
  join_status?: 'pending' | 'approved' | 'rejected';
  workspace: {
    id: string;
    name: string;
    slug: string;
    role_name: string;
    is_system: boolean;
    plan: string;
  };
};

export type ApiFailure = {
  code: string;
  message: string;
  details?: { field?: string; message: string }[];
};

const TOKEN_KEY = 'bisa.session.token';
const DRAFT_KEY = 'bisa.register.draft';
const SESSION_KEY = 'bisa.session';
const DEVICE_KEY = 'bisa.desktop.connected';
const DOWNLOAD_KEY = 'bisa.desktop.downloaded';

// API base URL: same origin by default (Go serves the build), overridable at
// build time via VITE_API_URL / PUBLIC_API_URL for the Rsbuild dev server.
const API_BASE = (import.meta.env.PUBLIC_API_URL as string | undefined) ?? '';

export class ApiError extends Error {
  status: number;
  code: string;
  details?: { field?: string; message: string }[];

  constructor(status: number, failure: ApiFailure) {
    super(failure.message);
    this.name = 'ApiError';
    this.status = status;
    this.code = failure.code;
    this.details = failure.details;
  }
}

function readEnvelope<T>(status: number, payload: unknown): T {
  const envelope = payload as {
    success?: boolean;
    data?: T;
    error?: ApiFailure;
  };

  if (!envelope.success) {
    throw new ApiError(
      status,
      envelope.error ?? { code: 'UNKNOWN', message: 'Permintaan gagal.' },
    );
  }
  return envelope.data as T;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getToken();
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (response.status === 204) {
    return undefined as T;
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const envelope = payload as { error?: ApiFailure } | null;
    if (response.status === 401 && token) {
      clearSession();
    }
    throw new ApiError(
      response.status,
      envelope?.error ?? { code: 'UNKNOWN', message: 'Permintaan gagal.' },
    );
  }
  return readEnvelope<T>(response.status, payload);
}

export type RegisterResult =
  | { status: 'session'; session: Session }
  | { status: 'verification'; email: string };

export async function register(input: {
  name: string;
  email: string;
  password: string;
  role: 'owner' | 'staff';
  business_name?: string;
  approval_pin?: string;
  invite_code?: string;
}): Promise<RegisterResult> {
  const payload = await apiRequest<
    Partial<Session> & { sent?: boolean; email?: string }
  >('/api/v1/auth/register', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  clearRegisterDraft();
  // Pendaftaran owner: akun menunggu verifikasi email, belum ada sesi.
  if (!payload?.token) {
    return { status: 'verification', email: payload?.email ?? input.email };
  }
  const session = payload as Session;
  resetDeviceConnection();
  saveSession(session);
  return { status: 'session', session };
}

/** Kirim ulang tautan verifikasi email untuk akun yang belum aktif. */
export async function requestEmailVerification(email: string): Promise<void> {
  await apiRequest<{ sent: boolean }>('/api/v1/auth/verify-email', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

/** Aktifkan akun dari tautan verifikasi lalu simpan sesi login. */
export async function confirmEmailVerification(
  token: string,
): Promise<Session> {
  const session = await apiRequest<Session>(
    '/api/v1/auth/verify-email/confirm',
    {
      method: 'POST',
      body: JSON.stringify({ token }),
    },
  );
  resetDeviceConnection();
  saveSession(session);
  return session;
}

export async function login(
  input: {
    email: string;
    password: string;
  },
  remember = true,
): Promise<Session> {
  const session = await apiRequest<Session>('/api/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  resetDeviceConnection();
  saveSession(session, remember);
  return session;
}

/** Minta tautan masuk sekali pakai dikirim ke email. */
export async function requestMagicLink(email: string): Promise<void> {
  await apiRequest<{ sent: boolean }>('/api/v1/auth/magic-link', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

/** Tukar token dari email menjadi sesi login. */
export async function verifyMagicLink(token: string): Promise<Session> {
  const session = await apiRequest<Session>('/api/v1/auth/magic-link/verify', {
    method: 'POST',
    body: JSON.stringify({ token }),
  });
  resetDeviceConnection();
  saveSession(session);
  return session;
}

export async function logout(): Promise<void> {
  const token = getToken();
  // Bersihkan sesi lokal lebih dulu agar UI langsung keluar dan tidak ada
  // request terlambat yang memakai token lama.
  clearSession();
  if (!token) return;
  // Cabut sesi di server tanpa menahan pengalihan ke halaman login.
  void fetch(`${API_BASE}/api/v1/auth/logout`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    keepalive: true,
  }).catch(() => {
    // Sesi lokal sudah dihapus; kegagalan revoke server tidak menahan logout.
  });
}

export async function me(): Promise<{
  user: Session['user'];
  store: Session['store'];
  role: Session['role'];
  join_status: Session['join_status'];
}> {
  return apiRequest('/api/v1/auth/me');
}

export function googleAuthUrl(desktop = false, invite?: string): string {
  const params = new URLSearchParams();
  if (desktop) params.set('desktop', '1');
  if (invite) params.set('invite', invite);
  const query = params.toString();
  return `${API_BASE}/api/v1/auth/google${query ? `?${query}` : ''}`;
}

export type Invitation = {
  id: string;
  email: string;
  permissions: string[];
  expires_at: string;
  link?: string;
};

export async function updateStoreProfile(input: {
  name: string;
  type: string;
  address: string;
}): Promise<Session['store']> {
  return apiRequest<Session['store']>('/api/v1/store', {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export function landingPathFor(
  session: Pick<Session, 'role' | 'store' | 'join_status'>,
): string {
  if (session.join_status === 'pending' || session.join_status === 'rejected') {
    return '/join-pending';
  }
  const roleName = session.role?.name;
  if (roleName === 'staff') {
    return '/workspace/tasks';
  }
  if (roleName === 'owner' && (!session.store?.name || !session.store?.type)) {
    return '/onboarding';
  }
  return '/workspace';
}

export async function createInvitation(input: {
  email: string;
  permissions: string[];
}): Promise<Invitation> {
  return apiRequest<Invitation>('/api/v1/invitations', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function listInvitations(): Promise<Invitation[]> {
  return apiRequest<Invitation[]>('/api/v1/invitations');
}

export type JoinRequest = {
  id: string;
  user_id: string;
  invite_id: string;
  name: string;
  email: string;
  status: 'pending' | 'approved' | 'rejected';
  requested_at: string;
};

export type WorkspaceMember = {
  id: string;
  name: string;
  role: string;
  is_active: boolean;
  is_self: boolean;
};

/** Ringkasan anggota yang dapat dilihat semua peran login, termasuk staf. */
export async function listWorkspaceMembers(): Promise<WorkspaceMember[]> {
  return apiRequest<WorkspaceMember[]>('/api/v1/members');
}

export type AccessSummary = {
  members: WorkspaceMember[];
  invitations: Invitation[];
  join_requests: JoinRequest[];
  can_manage: boolean;
};

/**
 * Payload kartu Hak Akses & Peran dalam satu request: anggota, undangan, dan
 * permintaan bergabung (atau ringkasan anggota saja untuk peran staf).
 */
export async function getAccessSummary(): Promise<AccessSummary> {
  return apiRequest<AccessSummary>('/api/v1/access-summary');
}

export async function getJoinRequestStatus(): Promise<
  JoinRequest['status'] | 'none'
> {
  const result = await apiRequest<{ status: JoinRequest['status'] | 'none' }>(
    '/api/v1/auth/join-status',
  );
  return result.status;
}

export async function listJoinRequests(): Promise<JoinRequest[]> {
  return apiRequest<JoinRequest[]>('/api/v1/invitations/join-requests');
}

export async function reviewJoinRequest(
  id: string,
  decision: 'approve' | 'reject',
): Promise<JoinRequest> {
  return apiRequest<JoinRequest>(
    `/api/v1/invitations/join-requests/${encodeURIComponent(id)}/${decision}`,
    {
      method: 'POST',
    },
  );
}

// desktopAuthUrl builds the custom-scheme URL that hands the session token to
// the BISA Desktop (Tauri) app.
export function desktopAuthUrl(token: string): string {
  return `bisa://auth?token=${encodeURIComponent(token)}`;
}

export async function completeGoogleLogin(token: string): Promise<Session> {
  const response = await fetch(`${API_BASE}/api/v1/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const envelope = (await response.json().catch(() => null)) as {
    success?: boolean;
    data?: {
      user: Session['user'];
      store: Session['store'];
      role: Session['role'];
      join_status?: Session['join_status'];
    };
    error?: ApiFailure;
  } | null;
  if (!response.ok || !envelope?.success || !envelope.data) {
    throw new ApiError(
      response.status,
      envelope?.error ?? {
        code: 'GOOGLE_FAILED',
        message: 'Gagal masuk dengan Google.',
      },
    );
  }
  const { user, store, role, join_status } = envelope.data;
  const session: Session = {
    token,
    expires_at: '',
    user,
    store,
    role,
    join_status,
    workspace: {
      id: store.id,
      name: store.name,
      slug: store.slug,
      role_name: role.name,
      is_system: role.is_system,
      plan: store.plan,
    },
  };
  resetDeviceConnection();
  saveSession(session);
  return session;
}

const SESSION_EVENT = 'bisa-session-change';

function emitSessionChange(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(SESSION_EVENT));
  }
}

export function subscribeSession(listener: () => void): () => void {
  window.addEventListener(SESSION_EVENT, listener);
  return () => window.removeEventListener(SESSION_EVENT, listener);
}

function sessionStorageTarget(remember?: boolean): Storage {
  if (remember === true) return localStorage;
  if (remember === false) return sessionStorage;
  if (localStorage.getItem(TOKEN_KEY) || localStorage.getItem(SESSION_KEY)) {
    return localStorage;
  }
  return sessionStorage.getItem(TOKEN_KEY) ||
    sessionStorage.getItem(SESSION_KEY)
    ? sessionStorage
    : localStorage;
}

export function saveSession(session: Session, remember?: boolean): void {
  const target = sessionStorageTarget(remember);
  const other = target === localStorage ? sessionStorage : localStorage;
  other.removeItem(TOKEN_KEY);
  other.removeItem(SESSION_KEY);
  target.setItem(TOKEN_KEY, session.token);
  target.setItem(SESSION_KEY, JSON.stringify(session));
  // DEVICE_KEY tidak dihapus di sini: saveSession juga dipanggil saat refresh
  // sesi (/auth/me). Reset hanya dilakukan saat login/registrasi baru.
  emitSessionChange();
}

/** Login baru di perangkat/browser ini wajib sinkron ulang. */
export function resetDeviceConnection(): void {
  localStorage.removeItem(DEVICE_KEY);
}

function readSessionItem(key: string): string | null {
  return localStorage.getItem(key) ?? sessionStorage.getItem(key);
}

export function getToken(): string | null {
  return readSessionItem(TOKEN_KEY);
}

export function getSession(): Session | null {
  const raw = readSessionItem(SESSION_KEY);
  if (!raw) {
    return null;
  }
  try {
    return JSON.parse(raw) as Session;
  } catch {
    return null;
  }
}

export function clearSession(): void {
  for (const storage of [localStorage, sessionStorage]) {
    storage.removeItem(TOKEN_KEY);
    storage.removeItem(SESSION_KEY);
  }
  localStorage.removeItem(DEVICE_KEY);
  emitSessionChange();
}

// shortcut: pairing desktop belum diverifikasi server; ganti ke status dari API saat endpoint device tersedia.
export function isDeviceConnected(): boolean {
  return localStorage.getItem(DEVICE_KEY) === '1';
}

export function markDeviceConnected(): void {
  localStorage.setItem(DEVICE_KEY, '1');
  emitSessionChange();
}

// shortcut: status unduh hanya catatan lokal browser; ganti ke endpoint unduhan saat tersedia.
export function hasDownloadedDesktop(): boolean {
  return localStorage.getItem(DOWNLOAD_KEY) === '1';
}

export function markDesktopDownloaded(): void {
  localStorage.setItem(DOWNLOAD_KEY, '1');
}

export function saveRegisterDraft(draft: RegisterDraft): void {
  sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
}

export function getRegisterDraft(): RegisterDraft | null {
  const raw = sessionStorage.getItem(DRAFT_KEY);
  if (!raw) {
    return null;
  }
  try {
    return JSON.parse(raw) as RegisterDraft;
  } catch {
    return null;
  }
}

export function clearRegisterDraft(): void {
  sessionStorage.removeItem(DRAFT_KEY);
}

export type SignedDevice = {
  id: string;
  device_name: string;
  device_type: string;
  user_agent: string;
  ip_address: string;
  created_at: string;
  last_seen_at: string;
  expires_at: string;
  current: boolean;
};

export async function listDevices(): Promise<SignedDevice[]> {
  return apiRequest<SignedDevice[]>('/api/v1/devices');
}

export async function revokeDevice(id: string): Promise<void> {
  return apiRequest<void>(`/api/v1/devices/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export type DesktopSource = {
  id: string;
  folder: string;
  file_name: string;
  file_path: string;
  kind: string;
  schema: string;
  rows: number;
  enabled: boolean;
  updated_at: string;
};

export type DesktopSyncLog = {
  id: string;
  source: string;
  folder: string;
  change: string;
  detail: string;
  status: string;
  duration_ms: number;
  size_bytes: number;
  created_at: string;
};

export async function listDesktopSources(): Promise<DesktopSource[]> {
  return apiRequest<DesktopSource[]>('/api/v1/desktop/sources');
}

export async function saveDesktopSources(
  sources: Omit<DesktopSource, 'updated_at'>[],
): Promise<DesktopSource[]> {
  return apiRequest<DesktopSource[]>('/api/v1/desktop/sources', {
    method: 'POST',
    body: JSON.stringify({ sources }),
  });
}

export async function listDesktopLogs(): Promise<DesktopSyncLog[]> {
  return apiRequest<DesktopSyncLog[]>('/api/v1/desktop/logs');
}

export type OverviewRange = '7d' | 'month';

export type OverviewTotals = {
  requests: number;
  tokens_in: number;
  tokens_out: number;
  tokens_total: number;
  cost_idr: number;
};

export type OverviewSummary = {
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
};

export type OverviewDaily = {
  date: string;
  requests: number;
  errors: number;
  tokens_in: number;
  tokens_out: number;
  tokens_total: number;
  cost_idr: number;
};

export type OverviewBreakdown = {
  model: string;
  requests: number;
  unpriced_requests?: number;
  tokens_in: number;
  tokens_out: number;
  tokens_total: number;
  cost_idr: number;
};

export type OverviewDesktop = {
  sources_total: number;
  sources_active: number;
  rows_total: number;
  last_sync_at: string | null;
};

export type OverviewActivity = {
  id: string;
  type: string;
  title: string;
  detail: string;
  status: string;
  created_at: string;
};

export type OverviewData = {
  range: OverviewRange;
  timezone: string;
  generated_at: string;
  summary: OverviewSummary;
  daily: OverviewDaily[];
  breakdown: OverviewBreakdown[];
  desktop: OverviewDesktop;
  recent_activity: OverviewActivity[];
};

/** Ringkasan Overview & Usage tenant, endpoint yang sama dengan BISA Desktop. */
export async function getOverview(
  range: OverviewRange = '7d',
): Promise<OverviewData> {
  return apiRequest<OverviewData>(`/api/v1/overview?range=${range}`);
}

export type GatewayProvider = {
  id: string;
  name: string;
  base_url: string;
  api_key: string;
  models: string[];
  status: 'Aktif' | 'Fallback' | 'Nonaktif';
  ping_ms: number;
  created_at: string;
  updated_at: string;
};

export type GatewayPricing = {
  model: string;
  provider: string;
  price_in: number;
  price_out: number;
  margin: number;
  updated_at: string;
};

export type GatewayLog = {
  id: string;
  store_id?: string;
  store_name: string;
  model: string;
  endpoint: string;
  usage_in: number;
  usage_out: number;
  latency_ms: number;
  status_code: number;
  detail: string;
  created_at: string;
};

export type GatewayTelemetry = {
  total_tokens_in: number;
  total_tokens_out: number;
  avg_latency_ms: number;
  p95_latency_ms: number;
  p99_latency_ms: number;
  error_rate: number;
  count_429: number;
  count_502: number;
  revenue: number;
  margin_percent: number;
  total_requests: number;
  active_providers: number;
  total_models: number;
};

export async function listGatewayProviders(): Promise<GatewayProvider[]> {
  return apiRequest<GatewayProvider[]>('/api/v1/superadmin/providers');
}

export async function saveGatewayProvider(input: {
  id?: string;
  name: string;
  base_url: string;
  api_key: string;
  models: string[];
  status: string;
}): Promise<GatewayProvider> {
  return apiRequest<GatewayProvider>('/api/v1/superadmin/providers', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function deleteGatewayProvider(id: string): Promise<void> {
  await apiRequest<void>(`/api/v1/superadmin/providers/${id}`, {
    method: 'DELETE',
  });
}

export async function testGatewayProvider(id: string): Promise<GatewayProvider> {
  return apiRequest<GatewayProvider>(
    `/api/v1/superadmin/providers/${id}/test`,
    { method: 'POST' },
  );
}

export async function listGatewayPricing(): Promise<GatewayPricing[]> {
  return apiRequest<GatewayPricing[]>('/api/v1/superadmin/pricing');
}

export async function saveGatewayPricing(
  rows: Omit<GatewayPricing, 'updated_at'>[],
): Promise<GatewayPricing[]> {
  return apiRequest<GatewayPricing[]>('/api/v1/superadmin/pricing', {
    method: 'PUT',
    body: JSON.stringify({ rows }),
  });
}

export async function listGatewayLogs(
  status = 'all',
): Promise<GatewayLog[]> {
  return apiRequest<GatewayLog[]>(
    `/api/v1/superadmin/logs?status=${encodeURIComponent(status)}`,
  );
}

export async function getGatewayTelemetry(): Promise<GatewayTelemetry> {
  return apiRequest<GatewayTelemetry>('/api/v1/superadmin/telemetry');
}
