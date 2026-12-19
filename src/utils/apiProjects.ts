import { API_BASE_URL, fetch, getHeaders, ApiClientError, detailFromResponse } from './apiClient';
import type { ResearchProject, SimulationParameters, SimulationResult } from '../types/research';
import { analyzeTitle as localAnalyzeTitle } from './ruleEngine';
import type { ParsedTitle } from './ruleEngine';
import { runMonteCarloSimulation as localSimulateScores } from './simulation';

export async function apiListProjects(): Promise<ResearchProject[] | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/projects`, {
      headers: getHeaders()
    });
    if (res.ok) return await res.json();
  } catch  {
    console.warn('Backend unavailable; server-authoritative project data could not be loaded');
  }
  return null;
}

export async function apiCreateProject(project: Omit<ResearchProject, 'id' | 'version'>): Promise<ResearchProject | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/projects`, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(project)
    });
    if (res.ok) return await res.json();
    const detail = await detailFromResponse(res);
    const error = new ApiClientError(res.status, detail);
    if (error.code) throw error;
    console.error('Failed to create project on backend', res.status, detail);
  } catch (e) {
    if (e instanceof ApiClientError) throw e;
    console.error('Failed to create project on backend', e);
  }
  return null;
}

export async function apiUpdateProject(project: ResearchProject, baseVersion?: number): Promise<ResearchProject | 'conflict' | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/projects/${project.id}`, {
      method: 'PUT',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ ...project, baseVersion })
    });
    if (res.ok) return await res.json();
    if (res.status === 409) return 'conflict';
  } catch (e) {
    console.error('Failed to update project on backend', e);
  }
  return null;
}

export async function apiRegisterPreRegistration(projectId: string): Promise<ResearchProject> {
  const res = await fetch(`${API_BASE_URL}/projects/${projectId}/preregistration`, {
    method: 'POST',
    headers: getHeaders()
  });
  if (!res.ok) throw new Error(`Protocol registration failed (${res.status})`);
  return res.json();
}

export async function apiDeleteProject(id: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/projects/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return res.ok;
  } catch (e) {
    console.error('Failed to delete project on backend', e);
  }
  return false;
}

export async function apiAnalyzeTitle(title: string): Promise<ParsedTitle> {
  try {
    const res = await fetch(`${API_BASE_URL}/analyzer/analyze-title`, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ title })
    });
    if (res.ok) {
      const data = await res.json();
      return {
        independentVariables: data.independentVariables || [],
        dependentVariables: data.dependentVariables || [],
        mediators: data.mediators || [],
        moderators: data.moderators || [],
        controls: data.controls || [],
        population: data.population,
        context: data.context,
        suggestedMethodology: data.suggestedMethodology,
        confidence: data.confidence,
        ambiguities: data.ambiguities,
        followUpQuestions: data.followUpQuestions,
        isFallback: data.isFallback
      };
    }
  } catch  {
    console.warn('Backend analyzer offline, falling back to rule engine');
  }
  return localAnalyzeTitle(title);
}

export async function apiSimulateScores(sampleSize: number, params: SimulationParameters): Promise<SimulationResult> {
  try {
    const res = await fetch(`${API_BASE_URL}/stats/simulate-scores?sampleSize=${sampleSize}`, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(params)
    });
    if (res.ok) return await res.json();
  } catch  {
    console.warn('Backend stats service offline, falling back to client-side Monte Carlo');
  }
  return localSimulateScores(sampleSize, params);
}

export async function apiInspectData(file: File, language: 'ar' | 'en'): Promise<{ qualityScore: number; issues: string[] } | null> {
  try {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch(`${API_BASE_URL}/stats/inspect-data?lang=${language}`, {
      method: 'POST',
      headers: getHeaders(),
      body: formData
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('Backend stats service inspect offline', e);
  }
  return null;
}

export async function apiValidateReadiness(projectId: string): Promise<{ readinessScore: number; isReady: boolean; recommendations: string[] } | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/projects/${projectId}/prediction/validate-readiness`, {
      method: 'POST',
      headers: getHeaders()
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('Readiness validation failed', e);
  }
  return null;
}

export async function apiUpdateProjectWorkflowProfile(
  projectId: string,
  payload: { activePathId?: string; completedSteps?: string[]; intelligenceProfile?: any }
): Promise<any> {
  try {
    const res = await fetch(`${API_BASE_URL}/projects/${projectId}/workflow-profile`, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload)
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('Failed to update workflow profile on backend', e);
  }
  return null;
}
