import { API_BASE_URL, fetch, getHeaders } from './apiClient';

export async function apiDeleteProjectComment(commentId: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/comments/${commentId}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    return res.ok;
  } catch (e) {
    console.error('Delete comment failed', e);
  }
  return false;
}

export async function apiGetPublicProfile(username: string): Promise<any | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/academic-foundation/public/${encodeURIComponent(username)}`);
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('Failed to fetch public profile', e);
  }
  return null;
}

export function apiGetPublicPhotoUrl(username: string): string {
  return `${API_BASE_URL}/academic-foundation/public/${encodeURIComponent(username)}/photo`;
}

export async function apiGetMyProfile(): Promise<any | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/academic-foundation/profile/me`, { headers: getHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('Failed to fetch profile', e);
  }
  return null;
}

export async function apiUpsertProfile(profile: any): Promise<any | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/academic-foundation/profile/upsert`, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(profile)
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('Failed to upsert profile', e);
  }
  return null;
}

export async function apiListScholarlyAssets(): Promise<any[] | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/academic-foundation/scholarly-assets`, { headers: getHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('Failed to list assets', e);
  }
  return null;
}

export async function apiCreateScholarlyAsset(asset: any): Promise<any | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/academic-foundation/scholarly-assets`, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(asset)
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('Failed to create asset', e);
  }
  return null;
}

export async function apiUpdateScholarlyAsset(assetId: string, asset: any): Promise<any | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/academic-foundation/scholarly-assets/${assetId}`, {
      method: 'PUT',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(asset)
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('Failed to update asset', e);
  }
  return null;
}

export async function apiDeleteScholarlyAsset(assetId: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/academic-foundation/scholarly-assets/${assetId}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return res.ok;
  } catch (e) {
    console.error('Failed to delete asset', e);
  }
  return false;
}


export async function apiListProjectComments(projectId: string, step?: string): Promise<any[] | null> {
  try {
    let url = `${API_BASE_URL}/comments/project/${projectId}`;
    if (step) {
      url += `?step=${step}`;
    }
    const res = await fetch(url, { headers: getHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('List comments failed', e);
  }
  return null;
}

export async function apiCreateProjectComment(body: { projectId: string; contentAr: string; step?: string; priority?: string }): Promise<any | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/comments/`, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(body)
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('Create comment failed', e);
  }
  return null;
}

export async function apiResolveProjectComment(commentId: string, resolved: boolean): Promise<any | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/comments/${commentId}/resolve`, {
      method: 'PATCH',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ resolved })
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('Resolve comment failed', e);
  }
  return null;
}


// ── Academic Foundation / Scholarly Assets ───────────────────────────────────

export interface ScholarlyAssetData {
  id: string;
  organization_id?: string;
  owner_user_id: string;
  title_ar?: string;
  title_en?: string;
  abstract_ar?: string;
  abstract_en?: string;
  asset_type: string;
  journal_name?: string;
  publication_date?: string;
  doi?: string;
  metadata_json?: Record<string, any>;
  created_at: string;
}

export async function apiGetScholarlyAssets(): Promise<ScholarlyAssetData[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/academic-foundation/scholarly-assets`, {
      headers: getHeaders()
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn('apiGetScholarlyAssets failed', e);
  }
  return [];
}
