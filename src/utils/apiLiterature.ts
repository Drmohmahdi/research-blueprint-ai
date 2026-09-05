import { API_BASE_URL, fetch, getHeaders } from './apiClient';

// ── Literature Synthesis & PRISMA Flow Persistence API ─────────────────────

export interface LiteratureStudyItem {
  id: string;
  author: string;
  year: number;
  sampleSize: number;
  effectSize: number;
  ciLower: number;
  ciUpper: number;
  source?: 'manual' | string;
  doi?: string;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface LiteratureSynthesisData {
  projectId: string;
  studies: LiteratureStudyItem[];
  totalStudies: number;
  totalSampleCount: number;
  pooledEffectSize: number;
  pooledLower: number;
  pooledUpper: number;
  heterogeneityQ: number;
  heterogeneityI2: number;
}

export interface PrismaFlowData {
  id?: string;
  projectId?: string;
  organizationId?: string;
  identified: number;
  duplicates: number;
  excludedScreening: number;
  excludedEligibility: number;
  screened?: number;
  eligible?: number;
  included?: number;
  source?: string;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export async function apiGetLiteratureSynthesis(projectId: string): Promise<LiteratureSynthesisData | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/projects/${projectId}/literature-synthesis`, {
      headers: getHeaders()
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn('apiGetLiteratureSynthesis failed', e);
  }
  return null;
}

export async function apiAddLiteratureStudy(
  projectId: string,
  study: Omit<LiteratureStudyItem, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
): Promise<LiteratureStudyItem | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/projects/${projectId}/literature-synthesis/studies`, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(study)
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('apiAddLiteratureStudy failed', e);
  }
  return null;
}

export async function apiUpdateLiteratureStudy(
  projectId: string,
  studyId: string,
  payload: { sampleSize?: number; effectSize?: number; ciLower?: number; ciUpper?: number; notes?: string }
): Promise<LiteratureStudyItem | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/projects/${projectId}/literature-synthesis/studies/${encodeURIComponent(studyId)}`, {
      method: 'PATCH',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload)
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('apiUpdateLiteratureStudy failed', e);
  }
  return null;
}

export async function apiImportLiteratureStudies(
  projectId: string,
  query: string,
  source: 'crossref' | 'pubmed' = 'crossref'
): Promise<{ query: string; source: string; imported: number; skipped: number; studies: LiteratureStudyItem[] } | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/projects/${projectId}/literature-synthesis/import`, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ query, source })
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('apiImportLiteratureStudies failed', e);
  }
  return null;
}

export async function apiDeleteLiteratureStudy(projectId: string, studyId: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/projects/${projectId}/literature-synthesis/studies/${studyId}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return res.ok;
  } catch (e) {
    console.error('apiDeleteLiteratureStudy failed', e);
  }
  return false;
}

export async function apiSyncLiteratureStudies(
  projectId: string,
  studies: LiteratureStudyItem[]
): Promise<LiteratureSynthesisData | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/projects/${projectId}/literature-synthesis/sync`, {
      method: 'PUT',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ studies })
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('apiSyncLiteratureStudies failed', e);
  }
  return null;
}

export async function apiClearLiteratureSynthesis(projectId: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/projects/${projectId}/literature-synthesis`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return res.ok;
  } catch (e) {
    console.error('apiClearLiteratureSynthesis failed', e);
  }
  return false;
}

export async function apiGetPrismaFlow(projectId: string): Promise<PrismaFlowData | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/projects/${projectId}/prisma-flow`, {
      headers: getHeaders()
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn('apiGetPrismaFlow failed', e);
  }
  return null;
}

export async function apiSavePrismaFlow(projectId: string, flow: PrismaFlowData): Promise<PrismaFlowData | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/projects/${projectId}/prisma-flow`, {
      method: 'PUT',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        identified: flow.identified,
        duplicates: flow.duplicates,
        excludedScreening: flow.excludedScreening,
        excludedEligibility: flow.excludedEligibility,
        source: flow.source || 'manual',
        notes: flow.notes
      })
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('apiSavePrismaFlow failed', e);
  }
  return null;
}

export async function apiResetPrismaFlow(projectId: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/projects/${projectId}/prisma-flow`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return res.ok;
  } catch (e) {
    console.error('apiResetPrismaFlow failed', e);
  }
  return false;
}
