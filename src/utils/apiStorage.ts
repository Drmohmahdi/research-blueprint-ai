import { API_BASE_URL, fetch, getHeaders } from './apiClient';

// ── Phase 08: Secure Files & Storage Operations API ─────────────────────────

export interface UploadedFileResponse {
  id: string;
  filename: string;
  mime_type: string;
  size_bytes: number;
  classification: string;
  created_at: string;
}

export async function apiUploadFile(
  fileOrProjectId?: File | string,
  maybeFile?: File,
  classification: string = 'INTERNAL',
  category: string = 'RESEARCH_ATTACHMENT'
): Promise<UploadedFileResponse | null> {
  try {
    let file: File | undefined;
    let projectId: string | undefined;

    if (fileOrProjectId instanceof File) {
      file = fileOrProjectId;
      projectId = undefined;
    } else {
      projectId = typeof fileOrProjectId === 'string' ? fileOrProjectId : undefined;
      file = maybeFile;
    }

    if (!file) {
      console.error('apiUploadFile: No file provided');
      return null;
    }

    const formData = new FormData();
    formData.append('file', file);
    if (projectId) formData.append('projectId', projectId);
    formData.append('classification', classification);
    formData.append('category', category);

    const headers = getHeaders();
    delete (headers as any)['Content-Type'];

    const res = await fetch(`${API_BASE_URL}/storage/upload`, {
      method: 'POST',
      headers,
      body: formData
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (e) {
    console.error('apiUploadFile failed:', e);
  }
  return null;
}

export async function apiListFiles(projectId?: string): Promise<UploadedFileResponse[] | null> {
  try {
    const query = projectId ? `?projectId=${encodeURIComponent(projectId)}` : '';
    const res = await fetch(`${API_BASE_URL}/storage/files${query}`, { headers: getHeaders() });
    if (res.ok) {
      return await res.json();
    }
  } catch (e) {
    console.error('apiListFiles failed:', e);
  }
  return null;
}

export async function apiGetFileMetadata(fileId: string): Promise<UploadedFileResponse | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/storage/files/${fileId}`, { headers: getHeaders() });
    if (res.ok) {
      return await res.json();
    }
  } catch (e) {
    console.error('apiGetFileMetadata failed:', e);
  }
  return null;
}

export async function apiDeleteFile(fileId: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/storage/files/${fileId}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return res.ok;
  } catch (e) {
    console.error('apiDeleteFile failed:', e);
  }
  return false;
}

export function apiDownloadFileUrl(fileId: string): string {
  return `${API_BASE_URL}/storage/files/${encodeURIComponent(fileId)}/download`;
}

export function apiGetDownloadUrl(fileId: string): string {
  return `${API_BASE_URL}/storage/files/${encodeURIComponent(fileId)}/download`;
}

export function apiDownloadExternalManuscriptUrl(token: string): string {
  return `${API_BASE_URL}/external-reviews/portal/${encodeURIComponent(token)}/manuscript`;
}
