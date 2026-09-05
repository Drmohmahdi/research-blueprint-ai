import { API_ROOT_URL, fetch } from './apiClient';

export { setApiAuthToken, setApiActiveOrgId, ApiClientError, isPlanLimitError } from './apiClient';
export * from './apiThesis';
export * from './apiPublication';
export * from './apiResearchDesign';
export * from './apiResearchData';
export * from './apiPrediction';
export * from './apiOrgs';
export * from './apiLiterature';
export * from './apiPromotion';
export * from './apiPeerReview';
export * from './apiNotifications';
export * from './apiSearch';
export * from './apiProjects';
export * from './apiAuth';
export * from './apiAdmin';
export * from './apiProfile';
export * from './apiReports';
export * from './apiStorage';

export async function checkBackendAlive(): Promise<boolean> {
  try {
    const res = await fetch(`${API_ROOT_URL}/health`, { method: 'GET', signal: AbortSignal.timeout(2000) });
    return res.ok;
  } catch {
    return false;
  }
}

