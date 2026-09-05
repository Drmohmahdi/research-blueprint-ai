import { API_BASE_URL, fetch, getHeaders, ApiClientError, detailFromResponse } from './apiClient';

// ── SaaS Organization API Helpers ───────────────────────────────────────────
export async function apiListOrganizations(): Promise<any[] | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/organizations`, { headers: getHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('List organizations failed', e);
  }
  return null;
}

export async function apiGetActiveOrganization(): Promise<any | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/organizations/active`, { headers: getHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('Get active organization failed', e);
  }
  return null;
}

export async function apiCreateOrganization(name: string, parentId?: string | null): Promise<any | null> {
  const slug = name.toLowerCase().trim()
    .replace(/[^\w\s-]/g, '') // remove non-alphanumeric except spaces and hyphens
    .replace(/[\s_]+/g, '-') // convert spaces and underscores to hyphens
    .replace(/^-+|-+$/g, '') // trim hyphens
    + '-' + Math.random().toString(36).substring(2, 6);

  try {
    const res = await fetch(`${API_BASE_URL}/organizations`, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ name, slug, parent_id: parentId })
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('Create organization failed', e);
  }
  return null;
}

export type OrganizationAuditLog = {
  id: string;
  userId?: string | null;
  organizationId?: string | null;
  action: string;
  details?: string | null;
  timestamp: string;
  username?: string | null;
  ip_address?: string | null;
};

export async function apiListOrganizationAuditLogs(filters?: { action?: string }): Promise<OrganizationAuditLog[] | null> {
  try {
    const params = new URLSearchParams();
    if (filters?.action) params.set('action', filters.action);
    const suffix = params.toString() ? `?${params.toString()}` : '';
    const res = await fetch(`${API_BASE_URL}/organizations/audit-logs${suffix}`, { headers: getHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('List organization audit logs failed', e);
  }
  return null;
}

export async function apiListMembers(): Promise<any[] | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/organizations/members`, { headers: getHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('List members failed', e);
  }
  return null;
}

export async function apiInviteMember(email: string, role: string): Promise<any | null> {
  try {
    const invite = await fetch(`${API_BASE_URL}/organizations/members/invite`, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ email, role })
    });
    if (invite.ok) return await invite.json();
    const detail = await detailFromResponse(invite);
    const error = new ApiClientError(invite.status, detail);
    if (error.code) throw error;
  } catch (e) {
    if (e instanceof ApiClientError) throw e;
    console.error('Invite member failed', e);
  }
  return null;
}

export async function apiPatchOrganizationMember(membershipId: string, payload: { role?: string; status?: string }): Promise<any | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/organizations/members/${encodeURIComponent(membershipId)}`, {
      method: 'PATCH',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('Patch organization member failed', e);
  }
  return null;
}

export async function apiRevokeInvitation(invitationId: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/organizations/invitations/${encodeURIComponent(invitationId)}/revoke`, {
      method: 'POST',
      headers: getHeaders(),
    });
    return res.ok;
  } catch (e) {
    console.error('Revoke invitation failed', e);
  }
  return false;
}

export async function apiListInvitations(): Promise<any[] | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/organizations/invitations`, { headers: getHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('List invitations failed', e);
  }
  return null;
}

export async function apiAcceptInvitation(token: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/organizations/invitations/accept`, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ token }),
    });
    return res.ok;
  } catch (e) {
    console.error('Accept invitation failed', e);
  }
  return false;
}

export async function apiGetBilling(): Promise<any | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/organizations/billing`, { headers: getHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('Get billing failed', e);
  }
  return null;
}

export async function apiSubscribe(planCode: string): Promise<any | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/organizations/billing/subscribe`, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ plan_code: planCode }),
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('Subscribe failed', e);
  }
  return null;
}

export async function apiCancelSubscription(immediately = false): Promise<any | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/billing/cancel`, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ immediately }),
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('Cancel subscription failed', e);
  }
  return null;
}

export async function apiReactivateSubscription(): Promise<any | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/billing/reactivate`, {
      method: 'POST',
      headers: getHeaders(),
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('Reactivate subscription failed', e);
  }
  return null;
}
