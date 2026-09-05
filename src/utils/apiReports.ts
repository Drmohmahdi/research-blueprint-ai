import { API_BASE_URL, fetch, getHeaders } from './apiClient';

// ── Phase 05: Academic Reporting & Export Engine API ────────────────────────

export interface ReportExportRequestPayload {
  report_type: 'RESEARCH_PROJECT' | 'LITERATURE_SYNTHESIS' | 'PRISMA_FLOW' | 'PROMOTION_READINESS' | 'PEER_REVIEW' | 'ACADEMIC_PROFILE';
  source_id: string;
  format: 'PDF' | 'DOCX' | 'JSON';
  language?: 'ar' | 'en' | 'bilingual';
  audience?: 'RESEARCHER' | 'AUTHOR' | 'SUPERVISOR' | 'COMMITTEE' | 'ADMIN' | 'PUBLIC';
  template_version?: string;
}

export interface ReportVerificationResult {
  valid: boolean;
  verification_code: string;
  report_type?: string;
  organization_name?: string;
  generated_at?: string;
  document_hash?: string;
  message: string;
}

export async function apiExportAcademicReport(
  payload: ReportExportRequestPayload
): Promise<{ blob: Blob; filename: string; integrityHash?: string } | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/reports/export`, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      console.error('apiExportAcademicReport failed:', res.status, res.statusText);
      return null;
    }

    const disposition = res.headers.get('Content-Disposition') || '';
    let filename = `baseerah-${payload.report_type.toLowerCase()}.${payload.format.toLowerCase()}`;
    const filenameMatch = disposition.match(/filename\*?=['"]?(?:UTF-\d['"]*)?([^;\r\n"']*)['"]?/i);
    if (filenameMatch && filenameMatch[1]) {
      filename = decodeURIComponent(filenameMatch[1]);
    }

    const integrityHash = res.headers.get('X-Report-Integrity-Hash') || undefined;
    const blob = await res.blob();
    return { blob, filename, integrityHash };
  } catch (e) {
    console.error('apiExportAcademicReport network error:', e);
    return null;
  }
}

export async function apiGetCanonicalReportContext(
  payload: ReportExportRequestPayload
): Promise<any | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/reports/context`, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload)
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('apiGetCanonicalReportContext failed:', e);
  }
  return null;
}

export async function apiVerifyReport(
  code: string
): Promise<ReportVerificationResult | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/reports/verify/${encodeURIComponent(code)}`);
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('apiVerifyReport failed:', e);
  }
  return null;
}
