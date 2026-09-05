from pydantic import BaseModel, ConfigDict
from typing import Optional, Dict, Any

# ── SaaS Schemas ─────────────────────────────────────────────────────────────

class OrganizationCreate(BaseModel):
    name: str
    slug: str
    organization_type: Optional[str] = "PERSONAL"
    country: Optional[str] = None
    timezone: Optional[str] = None
    billing_email: Optional[str] = None

class OrganizationResponse(BaseModel):
    id: str
    name: str
    slug: str
    parent_id: Optional[str] = None
    hierarchy_level: int = 0
    organization_type: str
    status: str
    owner_user_id: Optional[str]
    logo_url: Optional[str] = None
    country: Optional[str] = None
    timezone: Optional[str] = None
    default_language: Optional[str]
    data_region: Optional[str]
    billing_email: Optional[str] = None
    created_at: str
    model_config = ConfigDict(from_attributes=True)

class OrganizationMembershipResponse(BaseModel):
    id: str
    organization_id: str
    user_id: str
    role: str
    status: str
    joined_at: Optional[str]
    created_at: str
    username: Optional[str] = None
    email: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)

class OrganizationInvitationCreate(BaseModel):
    email: str
    role: str

class OrganizationInvitationResponse(BaseModel):
    id: str
    organization_id: str
    email: str
    role: str
    invited_by: str
    expires_at: str
    accepted_at: Optional[str] = None
    revoked_at: Optional[str] = None
    created_at: str
    token: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)

class PlanResponse(BaseModel):
    id: str
    code: str
    name: str
    description: Optional[str]
    billing_interval: str
    price: float
    currency: str
    limits_json: Dict[str, Any]
    features_json: Dict[str, Any]
    trial_days: int = 0
    model_config = ConfigDict(from_attributes=True)

class SubscriptionResponse(BaseModel):
    id: str
    organization_id: str
    plan_id: str
    status: str
    provider: str
    current_period_start: str
    current_period_end: str
    trial_ends_at: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)

class InvoiceResponse(BaseModel):
    id: str
    organization_id: str
    subscription_id: str
    invoice_number: str
    amount_total: float
    currency: str
    status: str
    issued_at: str
    paid_at: Optional[str] = None
    invoice_url: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)

class UsageResponse(BaseModel):
    quota: Dict[str, Any]
    usage: Dict[str, Any]

class AuditLogResponse(BaseModel):
    id: str
    userId: Optional[str]
    organizationId: Optional[str]
    action: str
    details: Optional[str]
    timestamp: str
    username: Optional[str] = None
    ip_address: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)

class UploadedFileResponse(BaseModel):
    id: str
    filename: str
    mime_type: str
    size_bytes: int
    classification: str
    created_at: str
    model_config = ConfigDict(from_attributes=True)
