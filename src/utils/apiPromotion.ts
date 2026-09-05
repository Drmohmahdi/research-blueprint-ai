import { API_BASE_URL, fetch, getHeaders } from './apiClient';

// ── Academic Promotion API ──────────────────────────────────────────────────


export interface PromotionCriterionData {
  id: string;
  policy_id: string;
  organization_id: string;
  code: string;
  title_ar: string;
  title_en: string;
  criterion_type: string;
  required_points: number;
  min_asset_count: number;
  rule_definition_json: Record<string, any>;
  weight: number;
  is_mandatory: boolean;
  sort_order: number;
}

export interface PromotionPolicyData {
  id: string;
  organization_id: string;
  name_ar: string;
  name_en: string;
  description_ar?: string;
  description_en?: string;
  target_rank: string;
  version: number;
  status: string;
  is_default: boolean;
  rules_json?: Record<string, any>;
  criteria: PromotionCriterionData[];
}

export interface PromotionEvidenceItemData {
  id: string;
  promotion_application_id: string;
  scholarly_asset_id: string;
  criterion_id?: string;
  eligibility_status: string;
  calculated_points: number;
  evidence_status: string;
  evidence_snapshot_json?: Record<string, any>;
  verification_status: string;
  notes?: string;
}

export interface CriterionEvaluationResultData {
  criterion_id: string;
  code: string;
  title_ar: string;
  title_en: string;
  criterion_type: string;
  is_mandatory: boolean;
  status: 'SATISFIED' | 'PARTIALLY_SATISFIED' | 'NOT_SATISFIED' | 'MISSING_EVIDENCE';
  required_value: number;
  actual_value: number;
  required_count: number;
  actual_count: number;
  points_earned: number;
  evidence_asset_ids: string[];
  explanation_ar: string;
  explanation_en: string;
  missing_items: string[];
}

export interface PromotionEvaluationResultData {
  application_id: string;
  policy_id: string;
  policy_name_ar: string;
  policy_name_en: string;
  policy_version: number;
  target_rank: string;
  readiness_percentage: number;
  is_fully_ready: boolean;
  total_calculated_points: number;
  total_required_points: number;
  total_evidence_count: number;
  mandatory_criteria_satisfied: boolean;
  criteria_results: CriterionEvaluationResultData[];
  recommendations_ar: string[];
  recommendations_en: string[];
  evaluated_at: string;
  is_stale: boolean;
  evaluation_fingerprint: string;
  disclaimer_ar: string;
  disclaimer_en: string;
}

export interface PromotionApplicationData {
  id: string;
  organization_id: string;
  user_id: string;
  policy_id: string;
  policy_version: number;
  current_rank?: string;
  target_rank: string;
  status: string;
  readiness_percentage: number;
  total_calculated_points: number;
  evaluation_summary_json?: PromotionEvaluationResultData;
  evaluation_fingerprint?: string;
  human_review_decision?: string;
  human_review_notes?: string;
  reviewer_user_id?: string;
  reviewed_at?: string;
  submitted_at?: string;
  created_at: string;
  updated_at: string;
  evidence_selections: PromotionEvidenceItemData[];
  committee_assignments?: Array<{ id: string; user_id: string; status: string }>;
  is_committee_member?: boolean;
  policy?: PromotionPolicyData;
}

export async function apiGetPromotionPolicies(): Promise<PromotionPolicyData[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/promotions/policies`, {
      headers: getHeaders()
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn('apiGetPromotionPolicies failed', e);
  }
  return [];
}

export async function apiGetMyPromotionApplication(): Promise<PromotionApplicationData | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/promotions/applications/my`, {
      headers: getHeaders()
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn('apiGetMyPromotionApplication failed', e);
  }
  return null;
}

export async function apiCreatePromotionApplication(payload: {
  target_rank: string;
  policy_id?: string;
  current_rank?: string;
}): Promise<PromotionApplicationData | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/promotions/applications`, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload)
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('apiCreatePromotionApplication failed', e);
  }
  return null;
}

export async function apiMapPromotionEvidence(
  applicationId: string,
  scholarlyAssetIds: string[],
  criterionId?: string
): Promise<PromotionApplicationData | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/promotions/applications/${applicationId}/evidence`, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        scholarly_asset_ids: scholarlyAssetIds,
        criterion_id: criterionId
      })
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('apiMapPromotionEvidence failed', e);
  }
  return null;
}

export async function apiRemovePromotionEvidence(
  applicationId: string,
  scholarlyAssetId: string
): Promise<PromotionApplicationData | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/promotions/applications/${applicationId}/evidence/${scholarlyAssetId}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('apiRemovePromotionEvidence failed', e);
  }
  return null;
}

export async function apiEvaluatePromotionApplication(
  applicationId: string
): Promise<PromotionEvaluationResultData | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/promotions/applications/${applicationId}/evaluate`, {
      method: 'POST',
      headers: getHeaders()
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('apiEvaluatePromotionApplication failed', e);
  }
  return null;
}

export async function apiSubmitPromotionApplication(
  applicationId: string
): Promise<PromotionApplicationData | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/promotions/applications/${applicationId}/submit`, {
      method: 'POST',
      headers: getHeaders()
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('apiSubmitPromotionApplication failed', e);
  }
  return null;
}

export async function apiAssignPromotionCommittee(applicationId: string, userId: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/promotions/applications/${applicationId}/committee`, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ user_id: userId })
    });
    return res.ok;
  } catch (e) {
    console.error('apiAssignPromotionCommittee failed', e);
  }
  return false;
}

export async function apiReviewPromotionApplication(applicationId: string, decision: string, notes: string): Promise<PromotionApplicationData | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/promotions/applications/${applicationId}/review`, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ decision, notes })
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('apiReviewPromotionApplication failed', e);
  }
  return null;
}

export async function apiListCommitteePromotionQueue(): Promise<PromotionApplicationData[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/promotions/applications/committee-queue`, { headers: getHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('apiListCommitteePromotionQueue failed', e);
  }
  return [];
}
