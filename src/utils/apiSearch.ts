import { API_BASE_URL, fetch, getHeaders } from './apiClient';

// ── Phase 09: Unified Search & Academic Discovery ────────────────────────────

export interface SearchResultItem {
  domain: string;
  entity_id: string;
  title: string;
  subtitle?: string | null;
  snippet?: string | null;
  status?: string | null;
  updated_at?: string | null;
  target?: string | null;
  metadata: Record<string, unknown>;
}

export interface SearchResponse {
  query: string;
  domains: string[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
  results: SearchResultItem[];
  domain_counts: Record<string, number>;
  hidden_domains: string[];
}

export const SEARCH_DOMAINS = [
  'PROJECT', 'LITERATURE', 'ASSET', 'PROFILE', 'PROMOTION', 'PEER_REVIEW', 'FILE', 'THESIS'
] as const;

export type SearchSort = 'relevance' | 'newest' | 'oldest' | 'title' | 'year';

export interface SearchParams {
  q?: string;
  domains?: string[];
  filters?: Record<string, unknown>;
  sort?: SearchSort;
  page?: number;
  limit?: number;
}

export async function apiSearch(params: SearchParams, signal?: AbortSignal): Promise<SearchResponse | null> {
  try {
    const query = new URLSearchParams();
    if (params.q) query.set('q', params.q);
    if (params.domains?.length) query.set('domains', params.domains.join(','));
    if (params.filters && Object.keys(params.filters).length > 0) {
      query.set('filters', JSON.stringify(params.filters));
    }
    query.set('sort', params.sort ?? 'relevance');
    query.set('page', String(params.page ?? 1));
    query.set('limit', String(params.limit ?? 20));
    const res = await fetch(`${API_BASE_URL}/search?${query.toString()}`, {
      headers: getHeaders(),
      signal
    });
    if (res.ok) {
      return await res.json();
    }
    return null;
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e;
    console.error('apiSearch failed:', e);
    return null;
  }
}

// ── Phase 10: Governed Academic AI ───────────────────────────────────────────

export interface AISourceRef {
  type: string;
  source_id: string;
  title?: string | null;
}

export interface AIUsageSummary {
  input_tokens?: number | null;
  output_tokens?: number | null;
  estimated_tokens?: number | null;
}

export interface AIAssistResponse {
  use_case: string;
  prompt_version: number;
  provider: string;
  model?: string | null;
  text: string;
  structured?: Record<string, unknown> | null;
  sources: AISourceRef[];
  grounded: boolean;
  requires_verification: boolean;
  human_authority: boolean;
  ai_generated: boolean;
  usage?: AIUsageSummary | null;
}

export const AI_USE_CASES = [
  'RESEARCH_QUESTION_ASSIST',
  'LITERATURE_SYNTHESIS_ASSIST',
  'METHODOLOGY_EXPLANATION',
  'ABSTRACT_DRAFT',
  'REVIEW_SUMMARY',
  'REVISION_CHECKLIST',
  'PROMOTION_EVIDENCE_SUMMARY',
  'ACADEMIC_WRITING_ASSIST',
] as const;

export type AIUseCaseName = (typeof AI_USE_CASES)[number];

export interface AIAssistParams {
  use_case: AIUseCaseName;
  question?: string;
  text?: string;
  project_id?: string;
  study_ids?: string[];
  case_id?: string;
  application_id?: string;
}

export async function apiAIAssist(
  params: AIAssistParams,
  signal?: AbortSignal
): Promise<AIAssistResponse | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/ai/assist`, {
      method: 'POST',
      headers: { ...getHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
      signal
    });
    if (res.ok) {
      return await res.json();
    }
    return null;
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e;
    console.error('apiAIAssist failed:', e);
    return null;
  }
}
