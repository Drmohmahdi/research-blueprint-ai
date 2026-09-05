from pydantic import BaseModel, ConfigDict, Field
from typing import List, Optional, Dict, Any

# --- Phase 05: Academic Reporting & Export Schemas ---

class ReportExportRequest(BaseModel):
    report_type: str = Field(..., description="RESEARCH_PROJECT, LITERATURE_SYNTHESIS, PRISMA_FLOW, PROMOTION_READINESS, PEER_REVIEW, ACADEMIC_PROFILE, THESIS_PROGRESS")
    source_id: str = Field(..., description="ID of the underlying domain entity")
    format: str = Field("PDF", description="PDF, DOCX, JSON")
    language: str = Field("ar", description="ar, en, bilingual")
    audience: str = Field("RESEARCHER", description="RESEARCHER, AUTHOR, SUPERVISOR, COMMITTEE, ADMIN, PUBLIC")
    template_version: str = Field("academic-standard-v1", description="Report template version")


class ReportVerificationResponse(BaseModel):
    valid: bool
    verification_code: str
    report_type: Optional[str] = None
    organization_name: Optional[str] = None
    generated_at: Optional[str] = None
    document_hash: Optional[str] = None
    message: str


# --- Phase 06: Academic Workflow Events & Notification Schemas ---

class NotificationResponse(BaseModel):
    id: str
    organization_id: str
    recipient_user_id: str
    category: str
    title_ar: str
    title_en: str
    message_ar: str
    message_en: str
    target_type: Optional[str] = None
    target_id: Optional[str] = None
    read_at: Optional[str] = None
    created_at: str

    model_config = ConfigDict(from_attributes=True)


class NotificationListResponse(BaseModel):
    items: List[NotificationResponse]
    total: int
    unread_count: int
    page: int
    limit: int


class UnreadCountResponse(BaseModel):
    unread_count: int


class NotificationPreferenceItem(BaseModel):
    category: str
    in_app_enabled: bool = True
    email_enabled: bool = True
    updated_at: Optional[str] = None


class NotificationPreferencesResponse(BaseModel):
    preferences: List[NotificationPreferenceItem]


class NotificationPreferencesUpdateRequest(BaseModel):
    preferences: List[NotificationPreferenceItem]


# ─────────────────────────────────────────────────────────────────────────────
# PHASE 09 — UNIFIED SEARCH & ACADEMIC DISCOVERY
# ─────────────────────────────────────────────────────────────────────────────

ALLOWED_SEARCH_DOMAINS = [
    "PROJECT", "LITERATURE", "ASSET", "PROFILE",
    "PROMOTION", "PEER_REVIEW", "FILE", "THESIS"
]

ALLOWED_SEARCH_SORTS = ["relevance", "newest", "oldest", "title", "year"]

class SearchResultItem(BaseModel):
    domain: str
    entity_id: str
    title: str
    subtitle: Optional[str] = None
    snippet: Optional[str] = None
    status: Optional[str] = None
    updated_at: Optional[str] = None
    target: Optional[str] = None
    metadata: Dict[str, Any] = {}

class SearchResponse(BaseModel):
    query: str
    domains: List[str]
    total: int
    page: int
    limit: int
    total_pages: int
    results: List[SearchResultItem]
    domain_counts: Dict[str, int]
    hidden_domains: List[str] = []


# ─────────────────────────────────────────────────────────────────────────────
# PHASE 10 — GOVERNED ACADEMIC AI
# ─────────────────────────────────────────────────────────────────────────────

class AISource(BaseModel):
    type: str
    source_id: str
    title: Optional[str] = None


class AIUsageSummary(BaseModel):
    input_tokens: Optional[int] = None
    output_tokens: Optional[int] = None
    estimated_tokens: Optional[int] = None


class AIResponse(BaseModel):
    use_case: str
    prompt_version: int
    provider: str
    model: Optional[str] = None
    text: str
    structured: Optional[Dict[str, Any]] = None
    sources: List[AISource] = []
    grounded: bool = False
    requires_verification: bool = True
    human_authority: bool = True
    ai_generated: bool = True
    usage: Optional[AIUsageSummary] = None
