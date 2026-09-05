import { API_BASE_URL, fetch, getHeaders } from './apiClient';

// ── Phase 06: Academic Workflow Events & Notifications API ──────────────────

export interface InAppNotification {
  id: string;
  organization_id: string;
  recipient_user_id: string;
  category: 'PROMOTION' | 'PEER_REVIEW' | 'RESEARCH_WORKFLOW' | 'SYSTEM' | string;
  title_ar: string;
  title_en: string;
  message_ar: string;
  message_en: string;
  target_type?: string | null;
  target_id?: string | null;
  read_at?: string | null;
  created_at: string;
}

export interface NotificationListResult {
  items: InAppNotification[];
  total: number;
  unread_count: number;
  page: number;
  limit: number;
}

export interface NotificationPreferenceItem {
  category: string;
  in_app_enabled: boolean;
  email_enabled: boolean;
  updated_at?: string | null;
}

export async function apiListNotifications(
  page: number = 1,
  limit: number = 20,
  unreadOnly: boolean = false,
  category?: string
): Promise<NotificationListResult | null> {
  try {
    let url = `${API_BASE_URL}/notifications?page=${page}&limit=${limit}`;
    if (unreadOnly) url += '&unread_only=true';
    if (category) url += `&category=${encodeURIComponent(category)}`;
    const res = await fetch(url, { headers: getHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('apiListNotifications failed:', e);
  }
  return null;
}

export async function apiGetUnreadNotificationCount(): Promise<number> {
  try {
    const res = await fetch(`${API_BASE_URL}/notifications/unread-count`, { headers: getHeaders() });
    if (res.ok) {
      const data = await res.json();
      return data.unread_count || 0;
    }
  } catch (e) {
    console.error('apiGetUnreadNotificationCount failed:', e);
  }
  return 0;
}

export async function apiMarkNotificationRead(id: string): Promise<InAppNotification | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/notifications/${id}/read`, {
      method: 'PATCH',
      headers: getHeaders()
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('apiMarkNotificationRead failed:', e);
  }
  return null;
}

export async function apiMarkNotificationUnread(id: string): Promise<InAppNotification | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/notifications/${id}/unread`, {
      method: 'PATCH',
      headers: getHeaders()
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('apiMarkNotificationUnread failed:', e);
  }
  return null;
}

export async function apiMarkAllNotificationsRead(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/notifications/read-all`, {
      method: 'POST',
      headers: getHeaders()
    });
    return res.ok;
  } catch (e) {
    console.error('apiMarkAllNotificationsRead failed:', e);
  }
  return false;
}

export async function apiGetNotificationPreferences(): Promise<NotificationPreferenceItem[] | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/notifications/preferences`, { headers: getHeaders() });
    if (res.ok) {
      const data = await res.json();
      return data.preferences || [];
    }
  } catch (e) {
    console.error('apiGetNotificationPreferences failed:', e);
  }
  return null;
}

export async function apiUpdateNotificationPreferences(
  preferences: NotificationPreferenceItem[]
): Promise<NotificationPreferenceItem[] | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/notifications/preferences`, {
      method: 'PUT',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ preferences })
    });
    if (res.ok) {
      const data = await res.json();
      return data.preferences || [];
    }
  } catch (e) {
    console.error('apiUpdateNotificationPreferences failed:', e);
  }
  return null;
}
