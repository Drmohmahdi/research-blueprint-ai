import { API_BASE_URL, fetch, getHeaders } from './apiClient';

export async function apiCaptureLead(payload: {
  name: string;
  email: string;
  organization?: string;
  intent?: string;
  message?: string;
  source_path?: string;
}): Promise<{ ok: boolean; intent?: string } | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/marketing/leads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return null;
    return res.json();
  } catch (e) {
    console.error('Marketing lead capture failed', e);
    return null;
  }
}

export type MarketingLead = {
  id: string;
  name: string;
  email: string;
  organization?: string | null;
  intent: string;
  message?: string | null;
  source_path?: string | null;
  status: string;
  notes?: string | null;
  created_at: string;
  updated_at: string;
};

export async function apiListMarketingLeads(filters?: { q?: string; status?: string }): Promise<MarketingLead[] | null> {
  try {
    const params = new URLSearchParams();
    if (filters?.q) params.set('q', filters.q);
    if (filters?.status) params.set('status', filters.status);
    const suffix = params.toString() ? `?${params.toString()}` : '';
    const res = await fetch(`${API_BASE_URL}/admin/leads${suffix}`, { headers: getHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('List marketing leads failed', e);
  }
  return null;
}

export async function apiUpdateMarketingLead(id: string, payload: { status: string; notes?: string }): Promise<MarketingLead | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/admin/leads/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('Update marketing lead failed', e);
  }
  return null;
}

export async function apiListAuditLogs(): Promise<any[] | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/organizations/audit-logs`, { headers: getHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('List audit logs failed', e);
  }
  return null;
}

export type AdminUser = {
  id: string;
  username: string;
  email: string;
  role: string;
  account_status: string;
  email_verified: boolean;
  created_at: string;
};

export type AdminAuditLog = {
  id: string;
  user_id?: string | null;
  username?: string | null;
  organization_id?: string | null;
  action: string;
  details?: string | null;
  ip_address?: string | null;
  timestamp: string;
};

export async function apiListAdminUsers(filters?: { q?: string; account_status?: string }): Promise<AdminUser[] | null> {
  try {
    const params = new URLSearchParams();
    if (filters?.q) params.set('q', filters.q);
    if (filters?.account_status) params.set('account_status', filters.account_status);
    const suffix = params.toString() ? `?${params.toString()}` : '';
    const res = await fetch(`${API_BASE_URL}/admin/users${suffix}`, { headers: getHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('List admin users failed', e);
  }
  return null;
}

export type AdminUserMembership = {
  organization_id: string;
  organization_name: string;
  organization_status: string;
  role: string;
  status: string;
  plan_code?: string | null;
  subscription_status?: string | null;
};

export type AdminUserDetail = AdminUser & {
  last_login_at?: string | null;
  session_count: number;
  memberships: AdminUserMembership[];
  recent_actions: AdminAuditLog[];
};

export async function apiGetAdminUser(userId: string): Promise<AdminUserDetail | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/admin/users/${encodeURIComponent(userId)}`, { headers: getHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('Get admin user failed', e);
  }
  return null;
}

export async function apiRevokeUserSessions(userId: string): Promise<{ ok: boolean } | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/admin/users/${encodeURIComponent(userId)}/revoke-sessions`, {
      method: 'POST',
      headers: getHeaders(),
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('Revoke user sessions failed', e);
  }
  return null;
}

export async function apiUpdateUserAccountStatus(userId: string, accountStatus: 'ACTIVE' | 'DISABLED'): Promise<{ ok: boolean } | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/admin/users/${encodeURIComponent(userId)}/status`, {
      method: 'PATCH',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ account_status: accountStatus }),
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('Update user status failed', e);
  }
  return null;
}

export type AdminOrganization = {
  id: string;
  name: string;
  slug: string;
  organization_type: string;
  status: string;
  member_count: number;
  plan_code?: string | null;
  subscription_status?: string | null;
  created_at: string;
};

export async function apiListAdminOrganizations(filters?: { q?: string; status?: string }): Promise<AdminOrganization[] | null> {
  try {
    const params = new URLSearchParams();
    if (filters?.q) params.set('q', filters.q);
    if (filters?.status) params.set('status', filters.status);
    const suffix = params.toString() ? `?${params.toString()}` : '';
    const res = await fetch(`${API_BASE_URL}/admin/organizations${suffix}`, { headers: getHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('List admin organizations failed', e);
  }
  return null;
}

export type AdminOrgDetail = AdminOrganization & {
  owner_user_id?: string | null;
  billing_email?: string | null;
  billing_interval?: string | null;
  current_period_start?: string | null;
  current_period_end?: string | null;
  usage: { projects: number; members: number; uploaded_files: number; ai_runs: number };
  members: { membership_id: string; user_id: string; username: string; role: string; status: string }[];
  pending_invitations: { id: string; email: string; role: string; created_at: string; expires_at: string }[];
  recent_actions: AdminAuditLog[];
};

export async function apiGetAdminOrganization(orgId: string): Promise<AdminOrgDetail | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/admin/organizations/${encodeURIComponent(orgId)}`, { headers: getHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('Get admin organization failed', e);
  }
  return null;
}

export async function apiChangeAdminOrganizationPlan(
  orgId: string,
  planCode: string,
  billingInterval: 'MONTHLY' | 'YEARLY' = 'MONTHLY',
): Promise<{ ok: boolean; plan_code?: string } | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/admin/organizations/${encodeURIComponent(orgId)}/plan`, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ plan_code: planCode, billing_interval: billingInterval }),
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('Change organization plan failed', e);
  }
  return null;
}

export async function apiUpdateOrganizationStatus(orgId: string, orgStatus: 'ACTIVE' | 'SUSPENDED'): Promise<{ ok: boolean } | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/admin/organizations/${encodeURIComponent(orgId)}/status`, {
      method: 'PATCH',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ status: orgStatus }),
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('Update organization status failed', e);
  }
  return null;
}

export async function apiListPlatformAuditLogs(filters?: { action?: string }): Promise<AdminAuditLog[] | null> {
  try {
    const params = new URLSearchParams();
    if (filters?.action) params.set('action', filters.action);
    const suffix = params.toString() ? `?${params.toString()}` : '';
    const res = await fetch(`${API_BASE_URL}/admin/audit-logs${suffix}`, { headers: getHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('List platform audit logs failed', e);
  }
  return null;
}

// ── Phase Admin: Platform Settings & System Status ───────────────────────────

export interface PlatformSettingsResponse {
  settings: Record<string, unknown>;
  settings_meta: Record<string, {
    key: string;
    value: unknown;
    value_type: string;
    description_ar?: string | null;
    description_en?: string | null;
    updated_at?: string | null;
  }>;
  feature_flags: Record<string, boolean>;
}

export interface SystemStatusResponse {
  version: string;
  database: string;
  storage: string;
  ai_provider: string;
  payment_provider: string;
  counts: Record<string, number>;
  recent_audit_count: number;
}

export async function apiGetFeatureFlags(): Promise<Record<string, boolean> | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/admin/feature-flags`, { headers: getHeaders() });
    if (res.ok) {
      const data = await res.json() as { feature_flags?: Record<string, boolean> };
      return data.feature_flags ?? {};
    }
  } catch (e) {
    console.error('Get feature flags failed', e);
  }
  return null;
}

export async function apiGetAdminSettings(): Promise<PlatformSettingsResponse | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/admin/settings`, { headers: getHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('Get admin settings failed', e);
  }
  return null;
}

export async function apiUpdateAdminSettings(settings: Record<string, unknown>): Promise<PlatformSettingsResponse | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/admin/settings`, {
      method: 'PUT',
      headers: { ...getHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ settings }),
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('Update admin settings failed', e);
  }
  return null;
}

export async function apiGetSystemStatus(): Promise<SystemStatusResponse | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/admin/status`, { headers: getHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('Get system status failed', e);
  }
  return null;
}

export async function apiListPlans(): Promise<any[] | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/organizations/plans`, { headers: getHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('List plans failed', e);
  }
  return null;
}
