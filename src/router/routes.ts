// Route path constants — single source of truth mapped to the Baseerah Academic Suite
export const ROUTES = {
  MARKETING_HOME:    '/',
  MARKETING_FEATURES:'/features',
  MARKETING_SOLUTIONS:'/solutions',
  MARKETING_HOW:     '/how-it-works',
  MARKETING_PRICING: '/pricing',
  MARKETING_FAQ:     '/faq',
  MARKETING_ABOUT:   '/about',
  MARKETING_CONTACT: '/contact',
  MARKETING_INSTITUTIONAL: '/institutional',
  MARKETING_TERMS:   '/terms',
  MARKETING_PRIVACY: '/privacy',
  LOGIN:             '/login',
  REGISTER:          '/login?mode=register',

  // Portal Gateway
  PORTAL:            '/app',
  DASHBOARD:         '/app/research', // maps to the core research dashboard for backward compatibility
  LIFECYCLE:         '/app/research/lifecycle',

  // Research Module
  PATHS:             '/app/research/paths',
  DECISION_CENTER:   '/app/research/decisions',
  PLANNING:          '/app/research/planning',
  MEASUREMENT:       '/app/research/study-design/measurement',
  ANALYSIS_PLAN:     '/app/research/study-design/analysis-plan',
  WIZARD:            '/app/research/wizard',
  ANALYZER:          '/app/research/study-design/analyzer',
  CONSISTENCY:       '/app/research/study-design/consistency',
  MODEL_BUILDER:     '/app/research/study-design/model',
  SAMPLE_CALC:       '/app/research/study-design/sample',
  SIMULATION:        '/app/research/simulation/lab',
  PREDICTOR:         '/app/research/simulation/predictor',
  DATA_QUALITY:      '/app/research/field/data-quality',
  RESEARCH_DATA:     '/app/research/data-analysis',
  PRE_REGISTRATION:  '/app/research/field/pre-registration',
  FIELD_MONITORING:  '/app/research/field/monitoring',
  LIT_SYNTHESIZER:   '/app/research/literature/synthesizer',
  PRISMA:            '/app/research/literature/prisma',
  QUALITATIVE:       '/app/research/literature/qualitative',
  PROGRESS:          '/app/research/progress',
  ASSISTANT:         '/app/research/study-design/assistant',

  // Publishing Module
  PUBLISHING:        '/app/publishing',
  REVIEW_SIM:        '/app/publishing/review',
  EXPORT:            '/app/publishing/export',

  // Peer Review Module
  PEER_REVIEW:       '/app/peer-review',
  PEER_REVIEW_ASSIGNMENTS: '/app/peer-review/assignments',
  EXTERNAL_REVIEW:   '/external-review/:token',

  // Promotion Module
  PROMOTION:         '/app/promotion',
  PROMOTION_REGULATIONS: '/app/promotion/regulations',

  // Academic Visibility Module (5th Module)
  VISIBILITY:         '/app/visibility',
  VISIBILITY_AUDIT:   '/app/visibility/audit',
  VISIBILITY_PLAN:    '/app/visibility/plan',
  VISIBILITY_REPORTS: '/app/visibility/reports',

  // Unified Academic Profile & Assets Routes
  PROFILE:            '/app/profile',
  PROFILE_IDENTIFIERS: '/app/profile/identifiers',
  PROFILE_AFFILIATIONS: '/app/profile/affiliations',
  ASSETS:             '/app/assets',
  ASSET_DETAILS:      '/app/assets/:assetId',


  // Phase 09 — Unified Search
  SEARCH:             '/app/search',

  // System
  DESIGN_SYSTEM:     '/system/design',
  SMOKE_TEST:        '/system/smoke',
  WORKSPACES:        '/saas/workspaces',
  BILLING:           '/saas/billing',
  AUDIT_LOGS:        '/saas/audit',
  ADMIN_CENTER:      '/admin/settings',

  // New Study Design Routes
  NEW_STUDY_DESIGN:      '/app/research/projects/:projectId/design',
  NEW_STUDY_DESIGN_STEP: '/app/research/projects/:projectId/design/:stepId',
  RESEARCH_COMMAND_CENTER: '/app/research/projects/:projectId/command-center',
  RESEARCH_OFFICE:        '/app/research/research-office',
  RESEARCH_TEAM:          '/app/research/projects/:projectId/team',


  // Dynamic Workspace Routes


  SEMINAR_PROPOSAL: '/organizations/:organizationId/projects/:projectId/paths/seminar-proposal',
  SEMINAR_PROPOSAL_STEP: '/organizations/:organizationId/projects/:projectId/paths/seminar-proposal/:stepId',
  THESIS_DEFENSE: '/organizations/:organizationId/projects/:projectId/paths/thesis-defense',
  THESIS_DEFENSE_STEP: '/organizations/:organizationId/projects/:projectId/paths/thesis-defense/:stepId',
  THESIS_OPERATIONS: '/app/research/thesis',
  GRADUATE_STUDIES: '/app/research/graduate-studies',
} as const;

export type RouteKey  = keyof typeof ROUTES;
export type RoutePath = (typeof ROUTES)[RouteKey];

/** Maps old currentView string IDs → URL paths (backward compatibility) */
export const VIEW_TO_PATH: Record<string, string> = {
  portal:             ROUTES.PORTAL,
  dashboard:          ROUTES.DASHBOARD,
  lifecycle:          ROUTES.LIFECYCLE,
  pathSelector:       ROUTES.PATHS,
  decisionCenter:     ROUTES.DECISION_CENTER,
  planning:           ROUTES.PLANNING,
  measurement:        ROUTES.MEASUREMENT,
  analysisPlan:       ROUTES.ANALYSIS_PLAN,
  wizard:             ROUTES.WIZARD,
  analyzer:           ROUTES.ANALYZER,
  consistency:        ROUTES.CONSISTENCY,
  modelBuilder:       ROUTES.MODEL_BUILDER,
  sampleCalc:         ROUTES.SAMPLE_CALC,
  simulation:         ROUTES.SIMULATION,
  outcomePredictor:   ROUTES.PREDICTOR,
  dataQuality:        ROUTES.DATA_QUALITY,
  researchData:       ROUTES.RESEARCH_DATA,
  preReg:             ROUTES.PRE_REGISTRATION,
  fidelity:           ROUTES.FIELD_MONITORING,
  litSynthesizer:     ROUTES.LIT_SYNTHESIZER,
  prisma:             ROUTES.PRISMA,
  qualitative:        ROUTES.QUALITATIVE,
  reviewSim:          ROUTES.REVIEW_SIM,
  progress:           ROUTES.PROGRESS,
  assistant:          ROUTES.ASSISTANT,
  peerReview:         ROUTES.PEER_REVIEW,
  export:             ROUTES.EXPORT,
  publishing:         ROUTES.PUBLISHING,
  promotion:          ROUTES.PROMOTION,
  promotionRegulations: ROUTES.PROMOTION_REGULATIONS,
  peerReviewAssignments: ROUTES.PEER_REVIEW_ASSIGNMENTS,
  researchCommandCenter: ROUTES.RESEARCH_COMMAND_CENTER,
  researchOffice:     ROUTES.RESEARCH_OFFICE,
  researchTeam:       ROUTES.RESEARCH_TEAM,
  visibility:         ROUTES.VISIBILITY,
  visibilityAudit:    ROUTES.VISIBILITY_AUDIT,
  visibilityPlan:     ROUTES.VISIBILITY_PLAN,
  visibilityReports:  ROUTES.VISIBILITY_REPORTS,
  profile:            ROUTES.PROFILE,
  profileIdentifiers: ROUTES.PROFILE_IDENTIFIERS,
  profileAffiliations: ROUTES.PROFILE_AFFILIATIONS,
  assets:             ROUTES.ASSETS,
  assetDetails:       ROUTES.ASSET_DETAILS,

  search:             ROUTES.SEARCH,

  designSystem:       ROUTES.DESIGN_SYSTEM,
  smokeTest:          ROUTES.SMOKE_TEST,
  saasWorkspaces:     ROUTES.WORKSPACES,
  saasBilling:        ROUTES.BILLING,
  saasAudit:          ROUTES.AUDIT_LOGS,
  adminCenter:        ROUTES.ADMIN_CENTER,
  newStudyDesign:     ROUTES.NEW_STUDY_DESIGN,
  newStudyDesignStep: ROUTES.NEW_STUDY_DESIGN_STEP,
  seminarProposal:    ROUTES.SEMINAR_PROPOSAL,
  seminarProposalStep: ROUTES.SEMINAR_PROPOSAL_STEP,
  thesisDefense:      ROUTES.THESIS_DEFENSE,
  thesisDefenseStep:  ROUTES.THESIS_DEFENSE_STEP,
  thesisOperations:   ROUTES.THESIS_OPERATIONS,
  graduateStudies:    ROUTES.GRADUATE_STUDIES,
};

/** Maps URL paths → old view IDs */
export const PATH_TO_VIEW: Record<string, string> = Object.fromEntries(
  Object.entries(VIEW_TO_PATH).map(([k, v]) => [v, k])
);

/** Resolve the shell view id for exact paths and parameterized academic routes. */
const WORKSPACE_PREFIXES = ['/app', '/saas', '/admin', '/organizations', '/system'] as const;

/** Authenticated shell paths. Unknown public URLs must not fall through to Login. */
export function isWorkspacePath(pathname: string): boolean {
  return WORKSPACE_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export function viewFromPathname(pathname: string): string {
  if (PATH_TO_VIEW[pathname]) return PATH_TO_VIEW[pathname];
  if (/^\/app\/research\/projects\/[^/]+\/design/.test(pathname)) return 'newStudyDesign';
  if (/^\/app\/research\/projects\/[^/]+\/command-center/.test(pathname)) return 'researchCommandCenter';
  if (/^\/app\/research\/projects\/[^/]+\/team/.test(pathname)) return 'researchTeam';
  if (/^\/app\/assets\/[^/]+/.test(pathname)) return 'assets';
  if (pathname.includes('/paths/seminar-proposal')) return 'seminarProposal';
  if (pathname.includes('/paths/thesis-defense')) return 'thesisDefense';
  if (pathname.startsWith('/app/publishing')) return 'publishing';
  if (pathname.startsWith('/app/peer-review')) return 'peerReview';
  if (pathname.startsWith('/app/promotion')) return 'promotion';
  if (pathname.startsWith('/app/visibility')) return 'visibility';
  if (pathname.startsWith('/app/research')) return 'dashboard';
  return 'portal';
}
