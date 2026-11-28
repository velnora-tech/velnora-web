// lib/api.ts — Central API client (Single Responsibility)
// All backend communication lives here. Components import from this file only.

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

export function getApiFileUrl(url?: string | null) {
  if (!url) return '';
  if (/^(https?:)?\/\//i.test(url) || url.startsWith('data:') || url.startsWith('blob:')) {
    return url;
  }
  return `${API_BASE}${url.startsWith('/') ? url : `/${url}`}`;
}

interface ApiOptions extends RequestInit {
  token?: string;
}

async function request<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const { token, ...fetchOptions } = options;
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(fetchOptions.headers || {}),
  };

  const res = await fetch(`${API_BASE}${path}`, { ...fetchOptions, headers });
  if (!res.ok) {
    const text = await res.text();
    let msg = res.status === 404
      ? 'This feature is currently unavailable. Please try again later.'
      : 'The request could not be completed. Please try again.';
    try {
      const parsed = JSON.parse(text);
      if (typeof parsed.error === 'string') {
        msg = parsed.error;
      } else if (typeof parsed.message === 'string') {
        msg = parsed.message;
      }
    } catch {
      // not JSON
    }
    if (path === '/auth/login' && res.status === 401) {
      msg = 'Invalid email or password. Please check your credentials and try again.';
    }
    throw new Error(msg);
  }
  return res.json() as Promise<T>;
}

// ── Auth ──────────────────────────────────────────────────
export interface LoginPayload { email: string; password: string; turnstile_token: string }
export interface LoginResponse { 
  token: string; 
  user?: User; 
  must_reset_password?: boolean;
  reset_token?: string;
}
export interface User { 
  id: number; 
  email: string; 
  name: string; 
  role: string; 
  client_code?: string; 
  company?: string; 
  phone?: string; 
  avatar?: string; 
  must_reset_password?: boolean;
  created_at?: string;
}

export const authApi = {
  login: (data: LoginPayload) =>
    request<LoginResponse>('/auth/login', { method: 'POST', body: JSON.stringify(data) }),

  register: (data: { name: string; email: string; password: string }) =>
    request<LoginResponse>('/auth/signup', { method: 'POST', body: JSON.stringify(data) }),

  oauthSync: (providerAccessToken: string) =>
    request<LoginResponse>('/auth/oauth-sync', { method: 'POST', token: providerAccessToken }),

  forgotPassword: (email: string) =>
    request<{ message: string }>('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),

  resetPassword: (token: string, new_password: string) =>
    request<{ message: string }>('/auth/reset-password', { method: 'POST', body: JSON.stringify({ token, new_password }) }),

  updateProfile: (data: { name?: string; company?: string; phone?: string; avatar?: string }, token: string) =>
    request<User>('/user/profile', { method: 'PUT', body: JSON.stringify(data), token }),

  changePassword: (data: { current_password?: string; new_password: string }, token: string) =>
    request<{ message: string }>('/user/change-password', { method: 'POST', body: JSON.stringify(data), token }),

  me: (token: string) =>
    request<User>('/me', { token }),

  listUsers: (token: string, signal?: AbortSignal) =>
    request<User[]>('/users', { token, signal }),
};

export interface AttendanceRecord {
  id: number;
  check_in: string;
  check_out: string | null;
  status: string;
}

export interface TeamAttendanceDay {
  user_id: number;
  name: string;
  role: string;
  check_in: string | null;
  check_out: string | null;
}

export interface LeaveForm {
  start_date: string;
  end_date: string;
  leave_type: string;
  reason: string;
}

export type LeaveDecision = 'approved' | 'rejected';
export type NewStaffRole = 'admin' | 'hr' | 'employee';

export interface LeaveRecord extends LeaveForm {
  id: number;
  user_id: number;
  status: 'pending' | LeaveDecision;
}

export const hrApi = {
  listTeam: (token: string, signal?: AbortSignal) => request<User[]>('/hr/team-members', { token, signal }),
  createTeamMember: (token: string, data: { name: string; email: string; password: string; role: NewStaffRole }) =>
    request<User>('/hr/team-members', { token, method: 'POST', body: JSON.stringify(data) }),
  removeTeamMember: (token: string, id: number) =>
    request<{ status: string }>(`/hr/team-members/${id}`, { token, method: 'DELETE' }),
  attendance: (token: string, userId?: number, signal?: AbortSignal) =>
    request<AttendanceRecord[] | null>(`/hr/attendance${userId === undefined ? '' : `?user_id=${userId}`}`, { token, signal }),
  teamAttendance: async (token: string, start: Date, end: Date, signal?: AbortSignal) => {
    const query = new URLSearchParams({ start: start.toISOString(), end: end.toISOString() });
    return request<TeamAttendanceDay[]>(`/hr/attendance/team?${query}`, { token, signal, cache: 'no-store' });
  },
  clock: (token: string, action: 'checkin' | 'checkout') =>
    request<{ status: string }>(`/hr/attendance/${action}`, { token, method: 'POST' }),
  leave: (token: string, team: boolean, signal?: AbortSignal) =>
    request<LeaveRecord[] | null>(team ? '/hr/leave/requests' : '/hr/leave/requests/my', { token, signal }),
  requestLeave: (token: string, data: LeaveForm) =>
    request<LeaveRecord>('/hr/leave/requests', { token, method: 'POST', body: JSON.stringify(data) }),
  reviewLeave: (token: string, id: number, status: LeaveDecision) =>
    request<{ status: string }>(`/hr/leave/requests/${id}`, { token, method: 'PATCH', body: JSON.stringify({ status }) }),
};

// ── Contact / CRM ─────────────────────────────────────────
export interface ContactPayload {
  name: string;
  email: string;
  company?: string;
  budget?: string;
  message: string;
  turnstile_token: string;
  region?: string;
  timeline?: string;
}

// We map the contact form to a CRM lead
export const contactApi = {
  submit: (data: ContactPayload) =>
    request('/crm/leads', { method: 'POST', body: JSON.stringify(data) }),
};

// ── Projects ──────────────────────────────────────────────
export interface Project {
  id: number;
  name: string;
  status: string;
  client_name: string;
  budget: number;
}

export const projectApi = {
  createWorkspace: (token: string, workspace: { name: string; requirements: string; budget: string; delivery_date: string | null }) =>
    request<Project>('/projects', { token, method: 'POST', body: JSON.stringify(workspace) }),

  list: (token: string) =>
    request<Project[]>('/projects', { token }),

  delete: (token: string, id: number | string) =>
    request<{ status: string }>(`/projects/${id}`, {
      token,
      method: 'DELETE',
    }),
};

// ── Health ────────────────────────────────────────────────
export interface ClientNotification {
  id: number;
  title: string;
  message: string;
  created_at: string;
  read: boolean;
}

export const clientNotificationsApi = {
  list: (token: string, signal?: AbortSignal) =>
    request<ClientNotification[]>('/client/notifications', { token, signal, cache: 'no-store' }),
  markRead: (token: string, throughId: number) =>
    request<{ saved: boolean }>('/client/notifications', {
      token, method: 'PATCH', body: JSON.stringify({ through_id: throughId }),
    }),
};

export const healthApi = {
  check: () => request<{ status: string }>('/health'),
};

// ── Assets (Creative Asset Library) ───────────────────────
export interface Asset {
  id: number;
  project_id: number;
  title: string;
  description: string;
  filename: string;
  s3_key: string | null;
  thumbnail_key: string | null;
  preview_key: string | null;
  category: string;
  uploaded_by: number | null;
  version: number;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  download_url?: string;
  preview_url?: string;
  thumbnail_url?: string;
  parent_id?: number | null;
  dimensions?: string;
  file_size?: number;
  tags?: string;
  download_count?: number;
}

export interface AssetFilterParams {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  status?: string;
  project_id?: number;
  parent_id?: number;
  sort_by?: string;
  sort_order?: string;
}

export interface AssetListResponse {
  assets: Asset[];
  total: number;
  page: number;
  limit: number;
}

function filenameFromContentDisposition(header: string | null) {
  if (!header) return '';
  const utf8Match = header.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8Match?.[1]) return decodeURIComponent(utf8Match[1]);
  const match = header.match(/filename="?([^"]+)"?/i);
  return match?.[1] || '';
}

export const assetApi = {
  list: (token: string, params: AssetFilterParams = {}) => {
    const query = new URLSearchParams();
    if (params.page) query.append('page', String(params.page));
    if (params.limit) query.append('limit', String(params.limit));
    if (params.search) query.append('search', params.search);
    if (params.category) query.append('category', params.category);
    if (params.status) query.append('status', params.status);
    if (params.project_id) query.append('project_id', String(params.project_id));
    if (params.parent_id) query.append('parent_id', String(params.parent_id));
    if (params.sort_by) query.append('sort_by', params.sort_by);
    if (params.sort_order) query.append('sort_order', params.sort_order);

    const queryString = query.toString();
    const path = `/assets${queryString ? `?${queryString}` : ''}`;
    return request<AssetListResponse>(path, { token });
  },

  upload: (token: string, projectId: number, formData: FormData) => {
    return fetch(`${API_BASE}/projects/${projectId}/assets`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        // Note: Do NOT set Content-Type header when sending FormData! The browser will set it automatically with the boundary string.
      },
      body: formData,
    }).then(async (res) => {
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || res.statusText);
      }
      return res.json() as Promise<Asset>;
    });
  },

  updateStatus: (token: string, id: number, status: 'approved' | 'rejected') =>
    request<{ status: string }>(`/assets/${id}/status`, {
      token,
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  deleteAsset: (token: string, id: number) =>
    request<{ message: string }>(`/assets/${id}`, {
      token,
      method: 'DELETE',
    }),

  downloadFileUrl: (id: number) =>
    getApiFileUrl(`/assets/${id}/file`),

  downloadFile: async (token: string, asset: Asset) => {
    const res = await fetch(assetApi.downloadFileUrl(asset.id), {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Download failed (${res.status}) from ${assetApi.downloadFileUrl(asset.id)}: ${text || res.statusText}`);
    }

    const contentType = res.headers.get('Content-Type') || '';
    if (contentType.includes('application/json')) {
      throw new Error('Download endpoint is still returning JSON. Restart or redeploy the backend so /assets/{id}/download streams the file.');
    }

    const blob = await res.blob();
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filenameFromContentDisposition(res.headers.get('Content-Disposition')) || asset.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(objectUrl);
  },

  summary: (token: string) =>
    request<DashboardSummary>('/assets/summary', { token }),
};

export interface DashboardSummary {
  total_assets: number;
  approved_assets: number;
  pending_review: number;
  needs_revision: number;
  total_downloads: number;
  storage_used: number;
}

export interface CreativeRequest {
  phase_id?: number | null;
  id: number;
  client_id: number;
  project_id: number | null;
  title: string;
  description: string;
  service_type: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  deadline: string | null;
  target_audience: string;
  platform: string;
  dimensions: string;
  reference_links: string;
  expected_deliverables: string;
  brand_guidelines: string;
  status: 'pending' | 'assigned' | 'working' | 'designing' | 'development' | 'review' | 'completed' | 'approved' | 'rejected' | 'needs_revision';
  assigned_to: number | null;
  progress: number;
  expected_delivery: string | null;
  created_at: string;
  updated_at: string;
  references?: CreativeRequestReference[];
  assigned_name?: string;
  project_name?: string;
}

export const creativeProductionStatuses: readonly CreativeRequest['status'][] = ['working', 'designing', 'development'];

export function isCreativeProduction(status: CreativeRequest['status']) {
  return creativeProductionStatuses.includes(status);
}

export interface CreativeRequestReference {
  id: number;
  creative_request_id: number;
  s3_key: string;
  filename: string;
  created_at: string;
  download_url?: string;
}

export interface CreativeComment {
  id: number;
  creative_request_id?: number | null;
  asset_id?: number | null;
  sender_id: number;
  sender_name?: string;
  sender_email?: string;
  sender_role?: string;
  message: string;
  attachment_key?: string | null;
  attachment_name?: string | null;
  created_at: string;
  attachment_url?: string;
}

export interface CreativeRequestHistory {
  id: number;
  creative_request_id: number;
  status: string;
  changed_by: number;
  changed_by_name?: string;
  notes: string;
  created_at: string;
}

export const creativeRequestApi = {
  create: (token: string, formData: FormData) => {
    return fetch(`${API_BASE}/creative-requests`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      body: formData,
    }).then(async (res) => {
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || res.statusText);
      }
      return res.json() as Promise<CreativeRequest>;
    });
  },

  list: (token: string, params: { status?: string; project_id?: number; assigned_to?: number; page?: number; limit?: number } = {}, signal?: AbortSignal) => {
    const query = new URLSearchParams();
    if (params.status) query.append('status', params.status);
    if (params.project_id) query.append('project_id', String(params.project_id));
    if (params.assigned_to) query.append('assigned_to', String(params.assigned_to));
    if (params.page) query.append('page', String(params.page));
    if (params.limit) query.append('limit', String(params.limit));

    const queryString = query.toString();
    return request<{ requests: CreativeRequest[]; total: number }>(`/creative-requests${queryString ? `?${queryString}` : ''}`, { token, signal });
  },

  get: (token: string, id: number) =>
    request<CreativeRequest>(`/creative-requests/${id}`, { token }),

  downloadReference: async (token: string, briefId: number, referenceId: number) => {
    const response = await fetch(`${API_BASE}/creative-requests/${briefId}/references/${referenceId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) throw new Error('Could not download this reference.');
    return response.blob();
  },

  updateStatus: (token: string, id: number, status: string, notes: string) =>
    request<{ message: string }>(`/creative-requests/${id}/status`, {
      token,
      method: 'PATCH',
      body: JSON.stringify({ status, notes }),
    }),

  updateProgress: (token: string, id: number, progress: number) =>
    request<{ message: string }>(`/creative-requests/${id}/progress`, {
      token,
      method: 'PATCH',
      body: JSON.stringify({ progress }),
    }),

  assign: (token: string, id: number, assignedTo: number | null) =>
    request<{ message: string }>(`/creative-requests/${id}/assign`, {
      token,
      method: 'PATCH',
      body: JSON.stringify({ assigned_to: assignedTo }),
    }),

  getHistory: (token: string, id: number) =>
    request<CreativeRequestHistory[]>(`/creative-requests/${id}/history`, { token }),

  delete: (token: string, id: number) =>
    request<{ message: string }>(`/creative-requests/${id}`, {
      token,
      method: 'DELETE',
    }),
};

export async function listAllCreativeRequests(token: string, signal: AbortSignal) {
  const results = new Map<number, CreativeRequest>();
  const limit = 50;
  let received = 0;
  for (let page = 1; !signal.aborted; page++) {
    const { requests, total } = await creativeRequestApi.list(token, { page, limit }, signal);
    for (const brief of requests ?? []) results.set(brief.id, brief);
    received += requests?.length ?? 0;
    if (!requests?.length || received >= total) break;
  }
  return [...results.values()];
}

export const commentApi = {
  addForAsset: (token: string, assetId: number, formData: FormData) => {
    return fetch(`${API_BASE}/assets/${assetId}/comments`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      body: formData,
    }).then(async (res) => {
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || res.statusText);
      }
      return res.json() as Promise<CreativeComment>;
    });
  },

  listForAsset: (token: string, assetId: number) =>
    request<CreativeComment[]>(`/assets/${assetId}/comments`, { token }),

  addForRequest: (token: string, requestId: number, formData: FormData) => {
    return fetch(`${API_BASE}/creative-requests/${requestId}/comments`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      body: formData,
    }).then(async (res) => {
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || res.statusText);
      }
      return res.json() as Promise<CreativeComment>;
    });
  },

  listForRequest: (token: string, requestId: number) =>
    request<CreativeComment[]>(`/creative-requests/${requestId}/comments`, { token }),
};

// ── Pricing Services ──────────────────────────────────────
export interface PricingItem {
  id: number;
  name: string;
  category: 'single' | 'monthly';
  price: number;
  price_suffix: string;
  features: string[];
  description: string;
  service_type: string;
  discount_price: number;
  discount_type: 'flat' | 'percent';
  discount_percent: number;
  enabled: boolean;
  created_at?: string;
  updated_at?: string;
}

export function getEffectivePrice(item: PricingItem): number {
  if (item.discount_type === 'percent') {
    if (item.discount_percent > 0 && item.discount_percent <= 100) {
      return Math.round(item.price * (100 - item.discount_percent)) / 100;
    }
  } else if (item.discount_price > 0 && item.discount_price < item.price) {
    return item.discount_price;
  }
  return item.price;
}

export function formatServicePrice(amount: number): string {
  return amount.toLocaleString('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

export const departmentPillars = ['CREATE', 'MARKET', 'GROW'] as const;
export type DepartmentPillar = typeof departmentPillars[number];
export const departmentIconOptions = {
  branding: 'Branding', web: 'Web', content: 'Content', social: 'Social media',
  performance: 'Advertising', seo: 'Search', email: 'Email', growth: 'Growth', other: 'General',
} as const;

export interface DepartmentItem {
  id: number;
  name: string;
  pillar: DepartmentPillar;
  scope: string;
  deliverables: string[];
  fulfillment: string;
  icon: keyof typeof departmentIconOptions;
  sort_order: number;
  published: boolean;
}

export const departmentApi = {
  list: async (signal?: AbortSignal) =>
    (await request<DepartmentItem[] | null>('/service-departments', { cache: 'no-store', signal })) ?? [],
  listAdmin: async (token: string, signal?: AbortSignal) =>
    (await request<DepartmentItem[] | null>('/admin/service-departments', { token, cache: 'no-store', signal })) ?? [],
  setEnabled: (token: string, id: number, enabled: boolean) =>
    request<{ enabled: boolean }>(`/admin/service-departments/${id}/availability`, {
      token, method: 'PATCH', body: JSON.stringify({ enabled }),
    }),
  save: (token: string, { id, ...data }: DepartmentItem) =>
    request<DepartmentItem>(id ? `/admin/service-departments/${id}` : '/admin/service-departments', {
      token, method: id ? 'PUT' : 'POST', body: JSON.stringify(data),
    }),
};

export const pricingApi = {
  list: async (signal?: AbortSignal) =>
    (await request<PricingItem[] | null>('/pricing', { cache: 'no-store', signal })) ?? [],
  listAdmin: async (token: string) =>
    (await request<PricingItem[] | null>('/admin/pricing', { token, cache: 'no-store' })) ?? [],
  setEnabled: (token: string, id: number, enabled: boolean) =>
    request<{ enabled: boolean }>(`/admin/pricing/${id}/availability`, {
      token, method: 'PATCH', body: JSON.stringify({ enabled }),
    }),

  create: (token: string, data: Omit<PricingItem, 'id' | 'enabled' | 'created_at' | 'updated_at'>) =>
    request<PricingItem>('/pricing', {
      token,
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (token: string, id: number, data: Omit<PricingItem, 'id' | 'enabled' | 'created_at' | 'updated_at'>) =>
    request<PricingItem>(`/pricing/${id}`, {
      token,
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  delete: (token: string, id: number) =>
    request<{ status: string }>(`/pricing/${id}`, {
      token,
      method: 'DELETE',
    }),
};

// ── Lead Management (CRM) ─────────────────────────────────
export interface Lead {
  id: number;
  name: string;
  email: string;
  company: string;
  budget: string;
  message: string;
  status: 'new' | 'contacted' | 'proposal' | 'won' | 'lost';
  ip_address?: string;
  ip_location?: string;
  region?: string;
  timeline?: string;
  created_at: string;
}

export interface ClientCredentialsResponse {
  client_id: number;
  client_code: string;
  username: string;
  email: string;
  temp_password?: string;
  is_new_account: boolean;
}

export const crmApi = {
  listLeads: (token: string) =>
    request<Lead[]>('/crm/leads', { token }),

  updateLeadStatus: (token: string, id: number, status: string) =>
    request<{ status: string }>(`/crm/leads/${id}/status`, {
      token,
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  markLeadWon: (token: string, id: number, data?: { accepted_services?: string[]; rejected_services?: string[]; admin_notes?: string }) =>
    request<{ status: string; project: any; credentials?: ClientCredentialsResponse }>(`/crm/leads/${id}/won`, {
      token,
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    }),
};

// ── Social Caption Generator ───────────────────────────────
export interface SocialCaptionPlatform {
  caption: string;
  hashtags: string[];
}

export interface SocialCaptionResult {
  instagram: SocialCaptionPlatform;
  linkedin:  SocialCaptionPlatform;
  facebook:  SocialCaptionPlatform;
  whatsapp:  SocialCaptionPlatform;
}

export interface SocialCaption extends SocialCaptionResult {
  id:         number;
  raw_update: string;
  created_by: number | null;
  created_at: string;
}

export interface SocialCaptionListResponse {
  captions: SocialCaption[];
  total:    number;
  page:     number;
  limit:    number;
}

export class CaptionGenerationError extends Error {}

const captionGenerationMessages: Partial<Record<number, string>> = {
  400: 'Enter an update between 5 and 1500 characters.',
  401: 'Sign in again to generate captions.',
  403: 'Caption generation requires staff access.',
  429: 'Too many caption requests. Try again in a minute.',
};

export const socialCaptionApi = {
  /** Calls the Next.js server-side route → Gemini. Returns unsaved caption. */
  generate: async (token: string, rawUpdate: string): Promise<SocialCaptionResult> => {
    const res = await fetch('/api/social-caption', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ rawUpdate }),
    });
    if (!res.ok) {
      throw new CaptionGenerationError(captionGenerationMessages[res.status] ?? 'Internal server error. Please try again.');
    }
    return res.json();
  },

  /** Persists a generated caption to the Go backend. */
  save: (token: string, rawUpdate: string, result: SocialCaptionResult) =>
    request<SocialCaption>('/social-captions', {
      token,
      method: 'POST',
      body: JSON.stringify({ raw_update: rawUpdate, ...result }),
    }),

  /** Lists caption history for the current staff user or all captions for admins. */
  list: (token: string, page = 1, limit = 20) => {
    const q = new URLSearchParams({ page: String(page), limit: String(limit) });
    return request<SocialCaptionListResponse>(`/social-captions?${q}`, { token });
  },
};

// ── AI Proposals & Scope-of-Work API ──────────────────────────
export interface ProposalPayload {
  leadName: string;
  company?: string;
  email: string;
  budget?: string;
  timeline?: string;
  services?: string[];
  clientRequirements?: string;
  customScopeNotes?: string;
}

export interface ProposalDeliverableCategory {
  category: string;
  items: string[];
  timeline: string;
}

export interface ProposalSprintPhase {
  phase: string;
  duration: string;
  keyMilestone: string;
  deliverables: string[];
}

export interface ProposalInvestmentTier {
  tierName: string;
  price: string;
  billingType: string;
  scopeSummary: string;
  stripeLinkPlaceholder?: string;
}

export interface ProposalResponse {
  title: string;
  targetCompany: string;
  contactPerson: string;
  executiveSummary: string;
  objectives: string[];
  deliverables: ProposalDeliverableCategory[];
  sprintPhases: ProposalSprintPhase[];
  investment: ProposalInvestmentTier[];
  guarantees: string[];
  emailDraft: {
    subject: string;
    body: string;
  };
  formattedMarkdown: string;
}

export const proposalApi = {
  generate: async (payload: ProposalPayload): Promise<ProposalResponse> => {
    const res = await fetch('/api/ai-proposal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(text || res.statusText);
    }
    return res.json();
  },
};

// ── Blog Articles API ──────────────────────────────────────
export interface BlogPostAuthor {
  name: string;
  role: string;
  avatar: string;
}

export interface BlogPostItem {
  id: number | string;
  category: string;
  read_time?: string;
  readTime?: string;
  date: string;
  author: BlogPostAuthor;
  author_name?: string;
  author_role?: string;
  author_avatar?: string;
  title: string;
  excerpt: string;
  image: string;
  badge_style?: string;
  badgeStyle?: string;
}

export const blogApi = {
  list: () =>
    request<BlogPostItem[]>('/blogs'),

  create: (token: string, data: any) =>
    request<BlogPostItem>('/blogs', {
      token,
      method: 'POST',
      body: JSON.stringify({
        category: data.category,
        read_time: data.readTime || data.read_time,
        date: data.date,
        author_name: data.author?.name || data.authorName || data.author_name,
        author_role: data.author?.role || data.authorRole || data.author_role,
        author_avatar: data.author?.avatar || data.authorAvatar || data.author_avatar,
        title: data.title,
        excerpt: data.excerpt,
        image: data.image,
        badge_style: data.badgeStyle || data.badge_style,
      }),
    }),

  update: (token: string, id: number | string, data: any) =>
    request<BlogPostItem>(`/blogs/${id}`, {
      token,
      method: 'PUT',
      body: JSON.stringify({
        category: data.category,
        read_time: data.readTime || data.read_time,
        date: data.date,
        author_name: data.author?.name || data.authorName || data.author_name,
        author_role: data.author?.role || data.authorRole || data.author_role,
        author_avatar: data.author?.avatar || data.authorAvatar || data.author_avatar,
        title: data.title,
        excerpt: data.excerpt,
        image: data.image,
        badge_style: data.badgeStyle || data.badge_style,
      }),
    }),

  delete: (token: string, id: number | string) =>
    request<{ status: string }>(`/blogs/${id}`, {
      token,
      method: 'DELETE',
    }),
};

// ── Portfolio / Case Studies ─────────────────────────────
export interface CaseStudyData {
  published?: boolean;
  sample?: boolean;
  id: string;
  client: string;
  industry: string;
  cat: string;
  result: string;
  metric: string;
  beforeAfter: string;
  desc: string;
  deliverables: string[];
  coverImage?: string;
  coverAlt?: string;
  color?: string;
  accent?: string;
  barPercent?: string;
  createdAt?: string;
  modalDetails?: {
    problem: string;
    solution: string;
    outcome: string;
  };
}

export const portfolioApi = {
  list: () => request<CaseStudyData[]>('/portfolio', { cache: 'no-store', signal: AbortSignal.timeout(5000) }),
  listAdmin: (token: string) => request<CaseStudyData[]>('/admin/portfolio', { token, cache: 'no-store' }),

  create: (token: string, data: Partial<CaseStudyData>) =>
    request<CaseStudyData>('/portfolio', { token, method: 'POST', body: JSON.stringify(data) }),

  update: (token: string, id: string, data: Partial<CaseStudyData>) =>
    request<CaseStudyData>(`/portfolio/${encodeURIComponent(id)}`, { token, method: 'PUT', body: JSON.stringify(data) }),

  delete: (token: string, id: string) =>
    request<{ success: boolean }>(`/portfolio/${encodeURIComponent(id)}`, { token, method: 'DELETE' }),
};

export interface WebsiteProfile {
  id: number;
  kind: 'team' | 'testimonial';
  name: string;
  role: string;
  body: string;
  photo: string;
  caption?: string;
  cutout?: string;
  parent_id?: number | null;
  employee_id?: number | null;
  linkedin_url?: string;
  instagram_url?: string;
  leadership?: boolean;
  published: boolean;
}

export const websiteProfilesApi = {
  employees: (token: string) => request<{ id: number; name: string }[]>('/admin/website-profiles/employees', { token, cache: 'no-store' }),
  list: () => request<WebsiteProfile[]>('/website-profiles', { cache: 'no-store', signal: AbortSignal.timeout(5000) }),
  listAdmin: (token: string) => request<WebsiteProfile[]>('/admin/website-profiles', { token, cache: 'no-store' }),
  save: (token: string, profile: WebsiteProfile) => request<WebsiteProfile>(
    '/admin/website-profiles' + (profile.id ? '/' + profile.id : ''),
    { token, method: profile.id ? 'PUT' : 'POST', body: JSON.stringify(profile) },
  ),
  setPublished: (token: string, id: number, published: boolean) => request<{ published: boolean }>(
    '/admin/website-profiles/' + id + '/visibility',
    { token, method: 'PATCH', body: JSON.stringify({ published }) },
  ),
};

export interface StaffNode {
  id: number;
  name: string;
  role: User['role'];
  title: string;
  manager_id: number | null;
  qualifications: number[];
}

export interface StaffRole { id: number; title: string; lead_id: number | null }

export interface WorkflowBrief {
  id: number;
  title: string;
  description: string;
  status: CreativeRequest['status'];
  phase_id: number | null;
  phase: string;
  owner_id: number | null;
  assigned_to: number | null;
  progress: number;
  design_approved: boolean;
  design_review_round: number;
  role_id: number | null;
  collaborators: number[];
}

type WorkflowAction = 'start' | 'submit-design' | 'approve-design' | 'revise-design' | 'advance' | 'assign' | 'progress';

export const staffWorkflowApi = {
  createProjectBrief: (token: string, projectId: number, brief: { title: string; description: string }) =>
    request<{ id: number }>(`/admin/projects/${projectId}/brief`, { token, method: 'POST', body: JSON.stringify(brief) }),
  structure: (token: string) => request<{
    staff: StaffNode[];
    phases: { id: number; label: string; owner_id: number | null; role_id: number | null }[];
    roles: StaffRole[];
    can_manage: boolean;
    super_admin_id?: number;
    viewer_id: number;
  }>('/admin/staff-structure', { token }),
  team: (token: string) => request<{ staff: StaffNode[]; can_manage: boolean }>('/assignment-workflow/team', { token }),
  queue: (token: string) => request<WorkflowBrief[]>('/assignment-workflow', { token }),
  roles: (token: string) => request<StaffRole[]>('/admin/staff-roles', { token }),
  saveRole: (token: string, body: StaffRole) =>
    request<StaffRole>('/admin/staff-roles', { token, method: 'PUT', body: JSON.stringify(body) }),
  saveMyTeam: (token: string, employee_ids: number[]) =>
    request('/admin/staff-structure/my-team', { token, method: 'PUT', body: JSON.stringify({ employee_ids }) }),
  saveStaff: (token: string, id: number, body: { title: string; manager_id: number | null; make_admin: boolean; qualifications: number[] }) =>
    request('/admin/staff-structure/members/' + id, { token, method: 'PUT', body: JSON.stringify(body) }),
  savePhase: (token: string, id: number, role_id: number | null) =>
    request('/admin/staff-structure/phases/' + id, { token, method: 'PUT', body: JSON.stringify({ role_id }) }),
  transition: (token: string, brief: WorkflowBrief, action: WorkflowAction, values: { assignee_ids?: number[]; progress?: number } = {}) =>
    request('/assignment-workflow/' + brief.id + '/transition', {
      token, method: 'POST', body: JSON.stringify({ action, phase_id: brief.phase_id, design_review_round: brief.design_review_round, ...values }),
    }),
};
