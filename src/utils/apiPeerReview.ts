import { API_BASE_URL, fetch, getHeaders } from './apiClient';

// ── Peer Review Workflow & External Portal APIs ───────────────────────────────

export interface PeerReviewCriterion {
  id: string;
  rubric_id?: string;
  code: string;
  title_ar: string;
  title_en: string;
  desc_ar?: string;
  desc_en?: string;
  response_type: 'SCORE' | 'YES_NO' | 'TEXT' | 'CHOICE';
  weight: number;
  is_mandatory: boolean;
  sort_order: number;
  options_json?: any;
}

export interface PeerReviewRubric {
  id: string;
  name_ar: string;
  name_en: string;
  rubric_type: string;
  version: number;
  is_default: boolean;
  criteria: PeerReviewCriterion[];
}

export interface ReviewCommentData {
  id?: string;
  submission_id?: string;
  case_id?: string;
  round_id?: string;
  section_key?: string;
  comment_type: 'AUTHOR_VISIBLE' | 'CONFIDENTIAL_TO_EDITOR';
  comment_text: string;
  author_response_text?: string;
  is_resolved?: boolean;
}

export interface ReviewCriterionResponseData {
  criterion_id: string;
  score_value?: number;
  text_value?: string;
  choice_value?: string;
  comments?: string;
}

export interface ReviewSubmissionData {
  id?: string;
  assignment_id: string;
  round_id: string;
  case_id: string;
  status: 'DRAFT' | 'SUBMITTED';
  recommendation: 'ACCEPT' | 'MINOR_REVISION' | 'MAJOR_REVISION' | 'REJECT';
  summary_evaluation_ar?: string;
  summary_evaluation_en?: string;
  total_weighted_score: number;
  is_confidential_to_editor: boolean;
  submitted_at?: string;
  responses: ReviewCriterionResponseData[];
  comments: ReviewCommentData[];
}

export interface ReviewerAssignmentData {
  id: string;
  case_id: string;
  round_id: string;
  reviewer_type: 'INTERNAL_REVIEWER' | 'EXTERNAL_REVIEWER';
  reviewer_user_id?: string;
  external_email?: string;
  external_name?: string;
  status: 'INVITED' | 'ACCEPTED' | 'DECLINED' | 'IN_PROGRESS' | 'SUBMITTED' | 'EXPIRED' | 'REVOKED';
  conflict_status: 'NO_CONFLICT' | 'POTENTIAL_CONFLICT' | 'CONFLICT_DECLARED';
  conflict_notes?: string;
  decline_reason?: string;
  due_at?: string;
  invited_at: string;
  accepted_at?: string;
  submitted_at?: string;
  submission?: ReviewSubmissionData;
  magic_link_url?: string;
}

export interface PeerReviewRoundData {
  id: string;
  case_id: string;
  round_number: number;
  manuscript_version: number;
  status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  manuscript_snapshot_json?: any;
  rubric_id?: string;
  rubric_snapshot_json?: any;
  decision: 'PENDING' | 'ACCEPTED' | 'REVISION_REQUIRED' | 'REJECTED';
  decision_notes?: string;
  decision_by_user_id?: string;
  decision_at?: string;
  created_at: string;
  rubric?: PeerReviewRubric;
  assignments: ReviewerAssignmentData[];
}

export interface PeerReviewCaseData {
  id: string;
  organization_id: string;
  owner_user_id?: string;
  author_name?: string;
  editor_user_id?: string;
  /** Server-computed: does the CURRENT caller hold editorial authority over
   * this case? Always use this to gate editor-only controls — never infer
   * it from organization role, which does not imply editorial authority. */
  is_editor: boolean;
  project_id?: string;
  scholarly_asset_id?: string;
  manuscript_version_id?: string;
  manuscript_fingerprint?: string;
  publication_submission_id?: string;
  title_ar: string;
  title_en: string;
  abstract_ar?: string;
  abstract_en?: string;
  discipline?: string;
  case_type: string;
  blind_type: 'SINGLE_BLIND' | 'DOUBLE_BLIND' | 'OPEN';
  status: 'DRAFT' | 'IN_REVIEW' | 'REVISION_REQUESTED' | 'DECIDED' | 'WITHDRAWN';
  current_round_number: number;
  created_at: string;
  updated_at: string;
  rounds: PeerReviewRoundData[];
  revisions: any[];
}

export interface PeerReviewCaseSummaryData {
  id: string;
  organization_id: string;
  title_ar: string;
  title_en: string;
  case_type: string;
  blind_type: 'SINGLE_BLIND' | 'DOUBLE_BLIND' | 'OPEN';
  status: 'DRAFT' | 'IN_REVIEW' | 'REVISION_REQUESTED' | 'DECIDED' | 'WITHDRAWN';
  current_round_number: number;
  /** Server-computed — see PeerReviewCaseData.is_editor. */
  is_editor: boolean;
  active_assignments_count: number;
  completed_reviews_count: number;
  created_at: string;
  updated_at: string;
}

export interface ExternalReviewerPortalData {
  assignment_id: string;
  case_id: string;
  round_id: string;
  round_number: number;
  manuscript_version: number;
  manuscript_title: string;
  manuscript_abstract?: string;
  case_type: string;
  blind_type: string;
  due_at?: string;
  assignment_status: string;
  conflict_status: string;
  reviewer_name?: string;
  rubric?: PeerReviewRubric;
  submission?: ReviewSubmissionData;
}

// ── Internal Peer Review API Calls ──────────────────────────────────────────

export async function apiListPeerReviewCases(): Promise<PeerReviewCaseSummaryData[] | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/peer-reviews/cases`, { headers: getHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('apiListPeerReviewCases failed', e);
  }
  return null;
}

export async function apiGetPeerReviewCase(caseId: string): Promise<PeerReviewCaseData | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/peer-reviews/cases/${caseId}`, { headers: getHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('apiGetPeerReviewCase failed', e);
  }
  return null;
}

export async function apiCreatePeerReviewCase(payload: {
  title_ar: string;
  title_en: string;
  abstract_ar?: string;
  abstract_en?: string;
  case_type?: string;
  blind_type?: string;
  project_id?: string;
}): Promise<PeerReviewCaseData | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/peer-reviews/cases`, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload)
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('apiCreatePeerReviewCase failed', e);
  }
  return null;
}

export async function apiGetMyReviewerAssignments(): Promise<ReviewerAssignmentData[] | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/peer-reviews/assignments/my`, { headers: getHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('apiGetMyReviewerAssignments failed', e);
  }
  return null;
}

export async function apiAcceptReviewAssignment(
  assignmentId: string,
  conflictStatus: string = 'NO_CONFLICT',
  conflictNotes?: string
): Promise<ReviewerAssignmentData | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/peer-reviews/assignments/${assignmentId}/accept`, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ conflict_status: conflictStatus, conflict_notes: conflictNotes })
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('apiAcceptReviewAssignment failed', e);
  }
  return null;
}

export async function apiDeclineReviewAssignment(
  assignmentId: string,
  reason?: string
): Promise<ReviewerAssignmentData | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/peer-reviews/assignments/${assignmentId}/decline`, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ decline_reason: reason })
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('apiDeclineReviewAssignment failed', e);
  }
  return null;
}

export async function apiSaveReviewDraft(
  assignmentId: string,
  payload: {
    recommendation?: string;
    summary_evaluation_ar?: string;
    summary_evaluation_en?: string;
    is_confidential_to_editor?: boolean;
    responses: ReviewCriterionResponseData[];
    comments: ReviewCommentData[];
  }
): Promise<ReviewSubmissionData | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/peer-reviews/assignments/${assignmentId}/draft`, {
      method: 'PUT',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload)
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('apiSaveReviewDraft failed', e);
  }
  return null;
}

export async function apiSubmitCompletedReview(
  assignmentId: string,
  payload: {
    recommendation: string;
    summary_evaluation_ar?: string;
    summary_evaluation_en?: string;
    is_confidential_to_editor?: boolean;
    responses: ReviewCriterionResponseData[];
    comments: ReviewCommentData[];
  }
): Promise<ReviewSubmissionData | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/peer-reviews/assignments/${assignmentId}/submit`, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload)
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('apiSubmitCompletedReview failed', e);
  }
  return null;
}

export async function apiAssignReviewerToRound(
  roundId: string,
  payload: {
    reviewer_type: 'INTERNAL_REVIEWER' | 'EXTERNAL_REVIEWER';
    reviewer_user_id?: string;
    external_email?: string;
    external_name?: string;
    due_at?: string;
  }
): Promise<ReviewerAssignmentData | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/peer-reviews/rounds/${roundId}/assignments`, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload)
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('apiAssignReviewerToRound failed', e);
  }
  return null;
}

export async function apiRecordEditorialDecision(
  caseId: string,
  decision: 'ACCEPTED' | 'REVISION_REQUIRED' | 'REJECTED',
  notes: string
): Promise<PeerReviewCaseData | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/peer-reviews/cases/${caseId}/decision`, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ decision, decision_notes: notes })
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('apiRecordEditorialDecision failed', e);
  }
  return null;
}

export async function apiStartPeerReviewRound(caseId: string): Promise<PeerReviewRoundData | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/peer-reviews/cases/${caseId}/rounds`, {
      method: 'POST',
      headers: getHeaders()
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('apiStartPeerReviewRound failed', e);
  }
  return null;
}

export async function apiUploadManuscriptRevision(caseId: string, payload: {
  title_ar: string;
  title_en: string;
  abstract_ar?: string;
  abstract_en?: string;
  response_to_reviewers?: string;
}): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/peer-reviews/cases/${caseId}/revisions`, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload)
    });
    return res.ok;
  } catch (e) {
    console.error('apiUploadManuscriptRevision failed', e);
  }
  return false;
}

// ── External Reviewer Portal API Calls ──────────────────────────────────────

export async function apiGetExternalReviewPortal(token: string): Promise<ExternalReviewerPortalData | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/external-reviews/portal/${token}`);
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('apiGetExternalReviewPortal failed', e);
  }
  return null;
}

export async function apiExternalAcceptReview(
  token: string,
  conflictStatus: string = 'NO_CONFLICT',
  conflictNotes?: string
): Promise<ExternalReviewerPortalData | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/external-reviews/portal/${token}/accept`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ conflict_status: conflictStatus, conflict_notes: conflictNotes })
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('apiExternalAcceptReview failed', e);
  }
  return null;
}

export async function apiExternalDeclineReview(token: string, reason?: string): Promise<ExternalReviewerPortalData | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/external-reviews/portal/${token}/decline`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ decline_reason: reason })
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('apiExternalDeclineReview failed', e);
  }
  return null;
}

export async function apiExternalSaveDraft(
  token: string,
  payload: {
    recommendation?: string;
    summary_evaluation_ar?: string;
    summary_evaluation_en?: string;
    is_confidential_to_editor?: boolean;
    responses: ReviewCriterionResponseData[];
    comments: ReviewCommentData[];
  }
): Promise<ReviewSubmissionData | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/external-reviews/portal/${token}/draft`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('apiExternalSaveDraft failed', e);
  }
  return null;
}

export async function apiExternalSubmitReview(
  token: string,
  payload: {
    recommendation: string;
    summary_evaluation_ar?: string;
    summary_evaluation_en?: string;
    is_confidential_to_editor?: boolean;
    responses: ReviewCriterionResponseData[];
    comments: ReviewCommentData[];
  }
): Promise<ReviewSubmissionData | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/external-reviews/portal/${token}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('apiExternalSubmitReview failed', e);
  }
  return null;
}
