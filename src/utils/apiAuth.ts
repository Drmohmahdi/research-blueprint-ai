import { API_BASE_URL, fetch, getHeaders, setApiAuthToken } from './apiClient';

export async function apiLogin(username: string, password: string): Promise<{ token: string; username: string; role: string; userId?: string } | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    if (res.ok) {
      const data = await res.json();
      setApiAuthToken(data.token);
      return data;
    }
  } catch (e) {
    console.error('Auth login failed', e);
  }
  return null;
}

export async function apiLogout(): Promise<void> {
  try {
    await fetch(`${API_BASE_URL}/auth/logout`, { method: 'POST' });
  } catch (e) {
    console.error('Auth logout failed', e);
  }
}

export async function apiRegister(username: string, password: string, email: string, role: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password, email, role })
    });
    if (!res.ok) return false;
    return true;
  } catch (e) {
    console.error('Auth registration failed', e);
  }
  return false;
}

export async function apiGetMe(): Promise<{
  id: string;
  username: string;
  email: string;
  role: string;
  account_status?: string;
  is_global_admin?: boolean;
  org_id?: string | null;
  org_role?: string | null;
  permissions?: string[];
  email_verified?: boolean;
} | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/auth/me`, { headers: getHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('Get current user failed', e);
  }
  return null;
}

export async function apiVerifyEmail(token: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/auth/verify-email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    });
    return res.ok;
  } catch (e) {
    console.error('Verify email failed', e);
    return false;
  }
}

export async function apiResendVerification(): Promise<{ ok: boolean; email_verified?: boolean; verification_token?: string } | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/auth/resend-verification`, {
      method: 'POST',
      headers: getHeaders(),
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('Resend verification failed', e);
  }
  return null;
}

export async function apiForgotPassword(email: string): Promise<{ ok: boolean; reset_token?: string } | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ email }),
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('Forgot password failed', e);
  }
  return null;
}

export type AuthSession = {
  id: string;
  expires_at: string;
  is_current: boolean;
};

export async function apiListSessions(): Promise<AuthSession[] | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/auth/sessions`, { headers: getHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('List sessions failed', e);
  }
  return null;
}

export async function apiRevokeOtherSessions(): Promise<{ ok: boolean; revoked: number } | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/auth/sessions/revoke-others`, {
      method: 'POST',
      headers: getHeaders(),
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('Revoke other sessions failed', e);
  }
  return null;
}

export async function apiRevokeSession(sessionId: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/auth/sessions/${encodeURIComponent(sessionId)}/revoke`, {
      method: 'POST',
      headers: getHeaders(),
    });
    return res.ok;
  } catch (e) {
    console.error('Revoke session failed', e);
  }
  return false;
}

export async function apiResetPassword(token: string, newPassword: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/auth/reset-password`, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ token, new_password: newPassword }),
    });
    return res.ok;
  } catch (e) {
    console.error('Reset password failed', e);
  }
  return false;
}
