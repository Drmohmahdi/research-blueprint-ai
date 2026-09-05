"""
Phase 03 (Admin) — Platform Administration & Settings API.

Persistent platform settings, feature flags, and system status — all guarded
by the global admin role (SYSTEMADMIN/ADMIN/SUPERADMIN/DEVELOPER).
"""
import datetime
import re
import secrets
import time
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, ConfigDict
from sqlalchemy import func, or_, text
from sqlalchemy.orm import Session

from ..db import get_db
from .. import models
from ..services.tenant_context import (
    GLOBAL_ADMIN_ROLES,
    get_tenant_context, TenantContext,
)

router = APIRouter(prefix="/admin", tags=["Platform Administration"])


# ── Schemas ───────────────────────────────────────────────────────────────────

class PlatformSettingItem(BaseModel):
    key: str
    value: Any
    value_type: str = "string"
    description_ar: Optional[str] = None
    description_en: Optional[str] = None
    updated_at: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class PlatformSettingsResponse(BaseModel):
    settings: Dict[str, Any]
    settings_meta: Dict[str, PlatformSettingItem]
    feature_flags: Dict[str, bool]


class PlatformSettingsUpdateRequest(BaseModel):
    settings: Dict[str, Any]
    """Key -> value dict. Existing keys are upserted; new keys created."""


class SystemStatusResponse(BaseModel):
    version: str
    database: str
    storage: str
    ai_provider: str
    payment_provider: str
    counts: Dict[str, int]
    recent_audit_count: int


class UserAccountStatusUpdate(BaseModel):
    account_status: str


LEAD_STATUSES = {"NEW", "CONTACTED", "DEMO", "CLOSED"}


class MarketingLeadOut(BaseModel):
    id: str
    name: str
    email: str
    organization: Optional[str] = None
    intent: str
    message: Optional[str] = None
    source_path: Optional[str] = None
    status: str
    notes: Optional[str] = None
    created_at: str
    updated_at: str


class MarketingLeadStatusUpdate(BaseModel):
    status: str
    notes: Optional[str] = None


class AdminUserOut(BaseModel):
    id: str
    username: str
    email: str
    role: str
    account_status: str
    email_verified: bool
    created_at: str


class AdminAuditLogOut(BaseModel):
    id: str
    user_id: Optional[str] = None
    username: Optional[str] = None
    organization_id: Optional[str] = None
    action: str
    details: Optional[str] = None
    ip_address: Optional[str] = None
    timestamp: str


class AdminOrgOut(BaseModel):
    id: str
    name: str
    slug: str
    organization_type: str
    status: str
    member_count: int
    plan_code: Optional[str] = None
    subscription_status: Optional[str] = None
    created_at: str


class OrganizationStatusUpdate(BaseModel):
    status: str


class OrganizationPlanUpdate(BaseModel):
    plan_code: str
    billing_interval: Optional[str] = "MONTHLY"


class AdminUserMembershipOut(BaseModel):
    organization_id: str
    organization_name: str
    organization_status: str
    role: str
    status: str
    plan_code: Optional[str] = None
    subscription_status: Optional[str] = None


class AdminUserDetailOut(AdminUserOut):
    last_login_at: Optional[str] = None
    session_count: int = 0
    memberships: List[AdminUserMembershipOut] = []
    recent_actions: List[AdminAuditLogOut] = []


class AdminOrgMemberOut(BaseModel):
    membership_id: str
    user_id: str
    username: str
    role: str
    status: str


class AdminOrgInvitationOut(BaseModel):
    id: str
    email: str
    role: str
    created_at: str
    expires_at: str


class AdminOrgUsageOut(BaseModel):
    projects: int
    members: int
    uploaded_files: int
    ai_runs: int


class AdminOrgDetailOut(AdminOrgOut):
    owner_user_id: Optional[str] = None
    billing_email: Optional[str] = None
    billing_interval: Optional[str] = None
    current_period_start: Optional[str] = None
    current_period_end: Optional[str] = None
    usage: AdminOrgUsageOut
    members: List[AdminOrgMemberOut] = []
    pending_invitations: List[AdminOrgInvitationOut] = []
    recent_actions: List[AdminAuditLogOut] = []


_MAINT_CACHE = {"value": False, "expires": 0.0}


def invalidate_maintenance_cache() -> None:
    _MAINT_CACHE["expires"] = 0.0


def is_platform_maintenance_mode(db: Optional[Session] = None) -> bool:
    now = time.monotonic()
    if now < _MAINT_CACHE["expires"]:
        return bool(_MAINT_CACHE["value"])
    close = False
    session = db
    if session is None:
        from ..db import SessionLocal
        session = SessionLocal()
        close = True
    try:
        row = session.query(models.PlatformSetting).filter(
            models.PlatformSetting.key == "platform.maintenance_mode"
        ).first()
        on = bool(row.value_json) if row is not None else False
        _MAINT_CACHE["value"] = on
        _MAINT_CACHE["expires"] = now + 5.0
        return on
    except Exception:
        return False
    finally:
        if close:
            session.close()


# ── Helpers ───────────────────────────────────────────────────────────────────

def _require_global_admin(ctx: TenantContext):
    if not ctx.is_global_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Global admin role required"
        )


SETTING_DEFAULT_META = {
    "platform.title_ar": {"value_type": "string", "description_ar": "اسم المنصة بالعربية", "description_en": "Platform title (Arabic)"},
    "platform.title_en": {"value_type": "string", "description_ar": "اسم المنصة بالإنجليزية", "description_en": "Platform title (English)"},
    "platform.contact_email": {"value_type": "string", "description_ar": "البريد الإلكتروني للتواصل", "description_en": "Contact email"},
    "platform.contact_phone": {"value_type": "string", "description_ar": "رقم الجوال للتواصل", "description_en": "Contact phone"},
    "platform.ai_model": {"value_type": "string", "description_ar": "نموذج الذكاء الاصطناعي الافتراضي", "description_en": "Default AI model"},
    "platform.announcement_ar": {"value_type": "string", "description_ar": "إعلان المنصة (عربي)", "description_en": "Platform announcement (Arabic)"},
    "platform.announcement_en": {"value_type": "string", "description_ar": "إعلان المنصة (إنجليزي)", "description_en": "Platform announcement (English)"},
    "platform.maintenance_mode": {"value_type": "bool", "description_ar": "وضع الصيانة", "description_en": "Maintenance mode"},
}
_FEATURE_FLAG_KEY = re.compile(r"^feature_flag\.[A-Z][A-Z0-9_]{0,63}$")
_CONTACT_EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _is_allowed_setting_key(key: str) -> bool:
    return key in SETTING_DEFAULT_META or bool(_FEATURE_FLAG_KEY.match(key))


def _extract_feature_flags(settings: Dict[str, Any]) -> Dict[str, bool]:
    flags: Dict[str, bool] = {}
    for key, value in settings.items():
        if key.startswith("feature_flag."):
            flags[key[len("feature_flag."):]] = bool(value)
    return flags


def _load_settings(db: Session) -> Dict[str, Any]:
    rows = db.query(models.PlatformSetting).all()
    out = {}
    for r in rows:
        if r.value_type == "bool":
            out[r.key] = bool(r.value_json) if r.value_json is not None else False
        elif r.value_type == "int":
            out[r.key] = int(r.value_json) if r.value_json is not None else 0
        elif r.value_type == "json":
            out[r.key] = r.value_json if r.value_json is not None else {}
        else:
            out[r.key] = str(r.value_json) if r.value_json is not None else ""
    return out


def _load_settings_meta(db: Session) -> Dict[str, PlatformSettingItem]:
    rows = db.query(models.PlatformSetting).all()
    out = {}
    for r in rows:
        val = r.value_json
        if r.value_type == "bool":
            val = bool(val) if val is not None else False
        elif r.value_type == "int":
            val = int(val) if val is not None else 0
        out[r.key] = PlatformSettingItem(
            key=r.key, value=val, value_type=r.value_type,
            description_ar=r.description_ar, description_en=r.description_en,
            updated_at=r.updated_at,
        )
    return out


def _ensure_defaults(db: Session):
    for key, meta in SETTING_DEFAULT_META.items():
        existing = db.query(models.PlatformSetting).filter(models.PlatformSetting.key == key).first()
        if not existing:
            default_val = {
                "platform.title_ar": "منصة بصيرة للبحث العلمي",
                "platform.title_en": "Baseerah Academic Suite",
                "platform.contact_email": "info@ehaastore.com",
                "platform.contact_phone": "0566007625",
                "platform.ai_model": "gemini-2.0-flash",
                "platform.announcement_ar": "",
                "platform.announcement_en": "",
                "platform.maintenance_mode": False,
            }.get(key, "")
            db.add(models.PlatformSetting(
                key=key,
                value_type=meta["value_type"],
                value_json=default_val if not isinstance(default_val, bool) else default_val,
                description_ar=meta.get("description_ar"),
                description_en=meta.get("description_en"),
                updated_at=datetime.datetime.now(datetime.UTC).isoformat(),
            ))
    db.commit()


# ── Endpoints ─────────────────────────────────────────────────────────────────

@router.get("/settings", response_model=PlatformSettingsResponse)
def get_admin_settings(
    db: Session = Depends(get_db),
    context: TenantContext = Depends(get_tenant_context),
):
    _require_global_admin(context)
    _ensure_defaults(db)
    settings = _load_settings(db)
    meta = _load_settings_meta(db)
    return PlatformSettingsResponse(
        settings=settings,
        settings_meta=meta,
        feature_flags=_extract_feature_flags(settings),
    )


class FeatureFlagsResponse(BaseModel):
    feature_flags: Dict[str, bool]


@router.get("/feature-flags", response_model=FeatureFlagsResponse)
def get_runtime_feature_flags(
    db: Session = Depends(get_db),
    context: TenantContext = Depends(get_tenant_context),
):
    """Any signed-in member can read flags so Admin Center toggles apply platform-wide."""
    if context.user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication required")
    return FeatureFlagsResponse(feature_flags=_extract_feature_flags(_load_settings(db)))


@router.put("/settings", response_model=PlatformSettingsResponse)
def update_admin_settings(
    req: PlatformSettingsUpdateRequest,
    db: Session = Depends(get_db),
    context: TenantContext = Depends(get_tenant_context),
):
    _require_global_admin(context)
    unknown = [key for key in req.settings if not _is_allowed_setting_key(key)]
    if unknown:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unknown settings are not allowed: {', '.join(sorted(unknown))}",
        )
    contact_email = req.settings.get("platform.contact_email")
    if isinstance(contact_email, str) and contact_email and not _CONTACT_EMAIL_RE.match(contact_email.strip()):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid contact email")
    now = datetime.datetime.now(datetime.UTC).isoformat()
    for key, value in req.settings.items():
        meta = SETTING_DEFAULT_META.get(key, {"value_type": "string"})
        # Determine value_type
        vtype = meta["value_type"]
        if isinstance(value, bool):
            vtype = "bool"
        elif isinstance(value, int):
            vtype = "int"
        elif isinstance(value, dict):
            vtype = "json"
        else:
            vtype = "string"
        existing = db.query(models.PlatformSetting).filter(models.PlatformSetting.key == key).first()
        if existing:
            existing.value_json = value if isinstance(value, (dict, list)) else value
            existing.value_type = vtype
            existing.updated_by = context.user.id
            existing.updated_at = now
        else:
            db.add(models.PlatformSetting(
                key=key,
                value_type=vtype,
                value_json=value if isinstance(value, (dict, list)) else value,
                description_ar=meta.get("description_ar"),
                description_en=meta.get("description_en"),
                updated_by=context.user.id,
                updated_at=now,
            ))
    if any(key == "platform.maintenance_mode" for key in req.settings):
        invalidate_maintenance_cache()
    db.add(models.AuditLog(
        id=secrets.token_hex(8),
        userId=context.user.id,
        organizationId=getattr(context.organization, "id", None),
        action="UPDATE_PLATFORM_SETTINGS",
        details="keys=" + ",".join(sorted(req.settings.keys())),
        after_json={"keys": sorted(req.settings.keys())},
        timestamp=now,
    ))
    db.commit()
    return get_admin_settings(db=db, context=context)


@router.get("/status", response_model=SystemStatusResponse)
def get_system_status(
    db: Session = Depends(get_db),
    context: TenantContext = Depends(get_tenant_context),
):
    _require_global_admin(context)
    db_status = "unavailable"
    try:
        db.execute(text("SELECT 1"))
        db_status = "ready"
    except Exception:
        pass
    from ..services.storage import storage_readiness
    storage_ready = storage_readiness() == "ready"
    from ..services.ai import GovernedAIService
    ai_status = GovernedAIService.status()
    ai_provider = ai_status["provider_status"]
    counts = {
        "organizations": db.query(func.count(models.Organization.id)).scalar() or 0,
        "users": db.query(func.count(models.User.id)).scalar() or 0,
        "projects": db.query(func.count(models.ResearchProject.id)).scalar() or 0,
        "literature_studies": db.query(func.count(models.LiteratureStudy.id)).scalar() or 0,
        "peer_review_cases": db.query(func.count(models.PeerReviewCase.id)).scalar() or 0,
        "promotion_applications": db.query(func.count(models.PromotionApplication.id)).scalar() or 0,
        "uploaded_files": db.query(func.count(models.UploadedFile.id)).scalar() or 0,
        "ai_runs": db.query(func.count(models.AIRun.id)).scalar() or 0,
    }
    recent_audit = db.query(func.count(models.AuditLog.id)).filter(
        models.AuditLog.timestamp >= datetime.datetime.now(datetime.UTC).isoformat().split("T")[0] + "T00:00:00"
    ).scalar() or 0
    return SystemStatusResponse(
        version="3.0.0",
        database=db_status,
        storage="ready" if storage_ready else "not_ready",
        ai_provider=ai_provider,
        payment_provider="not_configured",
        counts=counts,
        recent_audit_count=recent_audit,
    )


@router.patch("/users/{user_id}/status")
def update_user_account_status(
    user_id: str,
    body: UserAccountStatusUpdate,
    db: Session = Depends(get_db),
    context: TenantContext = Depends(get_tenant_context),
):
    """Platform-wide enable/disable. Does not grant the operator access to the
    target user's academic data — it only controls whether they can authenticate."""
    _require_global_admin(context)
    next_status = (body.account_status or "").upper()
    if next_status not in {"ACTIVE", "DISABLED"}:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="account_status must be ACTIVE or DISABLED")
    if user_id == context.user.id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="You cannot change your own account status")

    target = db.query(models.User).filter(models.User.id == user_id).first()
    if not target:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    if (target.role or "").upper() in GLOBAL_ADMIN_ROLES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot disable another platform administrator",
        )

    previous = getattr(target, "account_status", None) or "ACTIVE"
    target.account_status = next_status
    revoked = 0
    if next_status == "DISABLED":
        revoked = db.query(models.UserSession).filter(models.UserSession.userId == user_id).delete()

    now = datetime.datetime.now(datetime.UTC).isoformat()
    db.add(models.AuditLog(
        id=secrets.token_hex(8),
        userId=context.user.id,
        organizationId=context.organization.id,
        action="UPDATE_ACCOUNT_STATUS",
        details=f"user={user_id} {previous}->{next_status} sessions_revoked={revoked}",
        before_json={"account_status": previous},
        after_json={"account_status": next_status},
        timestamp=now,
    ))
    db.commit()
    return {"ok": True, "user_id": user_id, "account_status": next_status, "sessions_revoked": revoked}


def _lead_out(row: models.MarketingLead) -> MarketingLeadOut:
    return MarketingLeadOut(
        id=row.id,
        name=row.name,
        email=row.email,
        organization=row.organization,
        intent=row.intent,
        message=row.message,
        source_path=row.source_path,
        status=row.status,
        notes=row.notes,
        created_at=row.created_at,
        updated_at=row.updated_at,
    )


@router.get("/users", response_model=List[AdminUserOut])
def list_platform_users(
    q: Optional[str] = Query(default=None, max_length=120),
    account_status: Optional[str] = Query(default=None),
    limit: int = Query(default=100, ge=1, le=300),
    db: Session = Depends(get_db),
    context: TenantContext = Depends(get_tenant_context),
):
    _require_global_admin(context)
    query = db.query(models.User)
    status_filter = (account_status or "").upper()
    if status_filter in {"ACTIVE", "DISABLED"}:
        query = query.filter(models.User.account_status == status_filter)
    needle = (q or "").strip()
    if needle:
        like = f"%{needle}%"
        query = query.filter(or_(
            models.User.username.ilike(like),
            models.User.email.ilike(like),
            models.User.role.ilike(like),
        ))
    rows = query.order_by(models.User.created_at.desc()).limit(limit).all()
    return [
        AdminUserOut(
            id=row.id,
            username=row.username,
            email=row.email,
            role=row.role,
            account_status=getattr(row, "account_status", None) or "ACTIVE",
            email_verified=bool(getattr(row, "email_verified_at", None)),
            created_at=row.created_at,
        )
        for row in rows
    ]


@router.get("/organizations", response_model=List[AdminOrgOut])
def list_platform_organizations(
    q: Optional[str] = Query(default=None, max_length=120),
    org_status: Optional[str] = Query(default=None, alias="status"),
    limit: int = Query(default=100, ge=1, le=300),
    db: Session = Depends(get_db),
    context: TenantContext = Depends(get_tenant_context),
):
    """Directory of tenants. Does not expose academic files or review content."""
    _require_global_admin(context)
    query = db.query(models.Organization)
    status_filter = (org_status or "").upper()
    if status_filter in {"ACTIVE", "SUSPENDED"}:
        query = query.filter(models.Organization.status == status_filter)
    needle = (q or "").strip()
    if needle:
        like = f"%{needle}%"
        query = query.filter(or_(
            models.Organization.name.ilike(like),
            models.Organization.slug.ilike(like),
            models.Organization.organization_type.ilike(like),
        ))
    rows = query.order_by(models.Organization.created_at.desc()).limit(limit).all()
    org_ids = [row.id for row in rows]
    member_counts: Dict[str, int] = {}
    plan_by_org: Dict[str, tuple[Optional[str], Optional[str]]] = {}
    if org_ids:
        for org_id, count in db.query(
            models.OrganizationMembership.organization_id,
            func.count(models.OrganizationMembership.id),
        ).filter(
            models.OrganizationMembership.organization_id.in_(org_ids)
        ).group_by(models.OrganizationMembership.organization_id).all():
            member_counts[org_id] = int(count or 0)
        subs = db.query(models.Subscription).filter(
            models.Subscription.organization_id.in_(org_ids)
        ).all()
        plan_ids = {sub.plan_id for sub in subs if sub.plan_id}
        plans = {
            plan.id: plan.code
            for plan in db.query(models.Plan).filter(models.Plan.id.in_(plan_ids)).all()
        } if plan_ids else {}
        for sub in subs:
            previous = plan_by_org.get(sub.organization_id)
            prefer = (sub.status or "").upper() == "ACTIVE"
            if previous is None or prefer:
                plan_by_org[sub.organization_id] = (plans.get(sub.plan_id), sub.status)
    return [
        AdminOrgOut(
            id=row.id,
            name=row.name,
            slug=row.slug,
            organization_type=row.organization_type,
            status=row.status,
            member_count=member_counts.get(row.id, 0),
            plan_code=plan_by_org.get(row.id, (None, None))[0],
            subscription_status=plan_by_org.get(row.id, (None, None))[1],
            created_at=row.created_at,
        )
        for row in rows
    ]


def _plan_for_org(db: Session, org_id: str) -> tuple[Optional[str], Optional[models.Subscription]]:
    sub = db.query(models.Subscription).filter(models.Subscription.organization_id == org_id).first()
    if not sub:
        return None, None
    from ..services.billing.lifecycle import apply_due_subscription_transitions
    apply_due_subscription_transitions(db, sub)
    plan = db.query(models.Plan).filter(models.Plan.id == sub.plan_id).first()
    return (plan.code if plan else None), sub


def _audit_rows(db: Session, rows: List[models.AuditLog]) -> List[AdminAuditLogOut]:
    user_ids = {row.userId for row in rows if row.userId}
    names = {}
    if user_ids:
        for user in db.query(models.User).filter(models.User.id.in_(user_ids)).all():
            names[user.id] = user.username
    return [
        AdminAuditLogOut(
            id=row.id,
            user_id=row.userId,
            username=names.get(row.userId) if row.userId else None,
            organization_id=row.organizationId,
            action=row.action,
            details=row.details,
            ip_address=row.ip_address,
            timestamp=row.timestamp,
        )
        for row in rows
    ]


@router.get("/users/{user_id}", response_model=AdminUserDetailOut)
def get_platform_user_detail(
    user_id: str,
    db: Session = Depends(get_db),
    context: TenantContext = Depends(get_tenant_context),
):
    """Ops metadata only — no academic files, reviews, or dataset content."""
    _require_global_admin(context)
    target = db.query(models.User).filter(models.User.id == user_id).first()
    if not target:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    last_login = db.query(models.AuditLog).filter(
        models.AuditLog.userId == user_id,
        models.AuditLog.action == "LOGIN",
    ).order_by(models.AuditLog.timestamp.desc()).first()
    from .auth import count_live_sessions
    session_count = count_live_sessions(db, user_id)
    memberships = db.query(models.OrganizationMembership).filter(
        models.OrganizationMembership.user_id == user_id,
        models.OrganizationMembership.status != "REMOVED",
    ).all()
    org_ids = [row.organization_id for row in memberships]
    orgs = {
        org.id: org
        for org in db.query(models.Organization).filter(models.Organization.id.in_(org_ids)).all()
    } if org_ids else {}
    membership_out = []
    for row in memberships:
        org = orgs.get(row.organization_id)
        plan_code, sub = _plan_for_org(db, row.organization_id)
        membership_out.append(AdminUserMembershipOut(
            organization_id=row.organization_id,
            organization_name=org.name if org else row.organization_id,
            organization_status=org.status if org else "UNKNOWN",
            role=row.role,
            status=row.status,
            plan_code=plan_code,
            subscription_status=sub.status if sub else None,
        ))
    recent = db.query(models.AuditLog).filter(
        models.AuditLog.userId == user_id
    ).order_by(models.AuditLog.timestamp.desc()).limit(20).all()
    return AdminUserDetailOut(
        id=target.id,
        username=target.username,
        email=target.email,
        role=target.role,
        account_status=getattr(target, "account_status", None) or "ACTIVE",
        email_verified=bool(getattr(target, "email_verified_at", None)),
        created_at=target.created_at,
        last_login_at=last_login.timestamp if last_login else None,
        session_count=int(session_count),
        memberships=membership_out,
        recent_actions=_audit_rows(db, recent),
    )


@router.post("/users/{user_id}/revoke-sessions")
def revoke_user_sessions(
    user_id: str,
    db: Session = Depends(get_db),
    context: TenantContext = Depends(get_tenant_context),
):
    _require_global_admin(context)
    if user_id == context.user.id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="You cannot revoke your own sessions")
    target = db.query(models.User).filter(models.User.id == user_id).first()
    if not target:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    if (target.role or "").upper() in GLOBAL_ADMIN_ROLES:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot revoke sessions of another platform administrator")
    revoked = db.query(models.UserSession).filter(models.UserSession.userId == user_id).delete()
    now = datetime.datetime.now(datetime.UTC).isoformat()
    db.add(models.AuditLog(
        id=secrets.token_hex(8),
        userId=context.user.id,
        organizationId=context.organization.id,
        action="REVOKE_USER_SESSIONS",
        details=f"user={user_id} sessions_revoked={revoked}",
        timestamp=now,
    ))
    db.commit()
    return {"ok": True, "user_id": user_id, "sessions_revoked": revoked}


@router.get("/organizations/{org_id}", response_model=AdminOrgDetailOut)
def get_platform_organization_detail(
    org_id: str,
    db: Session = Depends(get_db),
    context: TenantContext = Depends(get_tenant_context),
):
    """Tenant ops view — members, plan, usage counts. No academic content."""
    _require_global_admin(context)
    target = db.query(models.Organization).filter(models.Organization.id == org_id).first()
    if not target:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Organization not found")
    plan_code, sub = _plan_for_org(db, org_id)
    member_rows = db.query(models.OrganizationMembership).filter(
        models.OrganizationMembership.organization_id == org_id,
        models.OrganizationMembership.status != "REMOVED",
    ).all()
    user_ids = [row.user_id for row in member_rows]
    names = {
        user.id: user.username
        for user in db.query(models.User).filter(models.User.id.in_(user_ids)).all()
    } if user_ids else {}
    invites = db.query(models.OrganizationInvitation).filter(
        models.OrganizationInvitation.organization_id == org_id,
        models.OrganizationInvitation.accepted_at.is_(None),
        models.OrganizationInvitation.revoked_at.is_(None),
    ).all()
    usage = AdminOrgUsageOut(
        projects=int(db.query(func.count(models.ResearchProject.id)).filter(
            models.ResearchProject.organizationId == org_id
        ).scalar() or 0),
        members=len(member_rows),
        uploaded_files=int(db.query(func.count(models.UploadedFile.id)).filter(
            models.UploadedFile.organization_id == org_id
        ).scalar() or 0),
        ai_runs=int(db.query(func.count(models.AIRun.id)).filter(
            models.AIRun.organization_id == org_id
        ).scalar() or 0),
    )
    recent = db.query(models.AuditLog).filter(
        models.AuditLog.organizationId == org_id
    ).order_by(models.AuditLog.timestamp.desc()).limit(20).all()
    return AdminOrgDetailOut(
        id=target.id,
        name=target.name,
        slug=target.slug,
        organization_type=target.organization_type,
        status=target.status,
        member_count=len(member_rows),
        plan_code=plan_code,
        subscription_status=sub.status if sub else None,
        created_at=target.created_at,
        owner_user_id=target.owner_user_id,
        billing_email=target.billing_email,
        billing_interval=sub.billing_interval if sub else None,
        current_period_start=sub.current_period_start if sub else None,
        current_period_end=sub.current_period_end if sub else None,
        usage=usage,
        members=[
            AdminOrgMemberOut(
                membership_id=row.id,
                user_id=row.user_id,
                username=names.get(row.user_id, row.user_id),
                role=row.role,
                status=row.status,
            )
            for row in member_rows
        ],
        pending_invitations=[
            AdminOrgInvitationOut(
                id=row.id,
                email=row.email,
                role=row.role,
                created_at=row.created_at,
                expires_at=row.expires_at,
            )
            for row in invites
        ],
        recent_actions=_audit_rows(db, recent),
    )


@router.patch("/organizations/{org_id}/status")
def update_organization_status(
    org_id: str,
    body: OrganizationStatusUpdate,
    db: Session = Depends(get_db),
    context: TenantContext = Depends(get_tenant_context),
):
    """Suspend or restore a tenant. Does not delete research data."""
    _require_global_admin(context)
    next_status = (body.status or "").upper()
    if next_status not in {"ACTIVE", "SUSPENDED"}:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="status must be ACTIVE or SUSPENDED")
    if org_id == context.organization.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot change status of the organization you are currently using",
        )
    target = db.query(models.Organization).filter(models.Organization.id == org_id).first()
    if not target:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Organization not found")
    previous = target.status
    now = datetime.datetime.now(datetime.UTC).isoformat()
    target.status = next_status
    target.updated_at = now
    target.suspended_at = now if next_status == "SUSPENDED" else None
    db.add(models.AuditLog(
        id=secrets.token_hex(8),
        userId=context.user.id,
        organizationId=context.organization.id,
        action="UPDATE_ORGANIZATION_STATUS",
        details=f"org={org_id} {previous}->{next_status}",
        before_json={"status": previous},
        after_json={"status": next_status},
        timestamp=now,
    ))
    db.commit()
    return {"ok": True, "organization_id": org_id, "status": next_status}


@router.post("/organizations/{org_id}/plan")
def change_organization_plan(
    org_id: str,
    body: OrganizationPlanUpdate,
    db: Session = Depends(get_db),
    context: TenantContext = Depends(get_tenant_context),
):
    """Override another tenant's plan. Does not charge a payment provider."""
    _require_global_admin(context)
    if org_id == context.organization.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot change the plan of the organization you are currently using",
        )
    interval = (body.billing_interval or "MONTHLY").upper()
    if interval not in {"MONTHLY", "YEARLY"}:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="billing_interval must be MONTHLY or YEARLY")
    from ..services.billing.bootstrap import ensure_organization_subscription, ensure_plans_and_pricing_seeded
    ensure_plans_and_pricing_seeded(db)
    target_plan = db.query(models.Plan).filter(
        models.Plan.code == (body.plan_code or "").upper(),
        models.Plan.is_active.is_(True),
    ).first()
    if not target_plan:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Plan not found")
    target_org = db.query(models.Organization).filter(models.Organization.id == org_id).first()
    if not target_org:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Organization not found")
    sub = ensure_organization_subscription(db, org_id)
    previous = db.query(models.Plan).filter(models.Plan.id == sub.plan_id).first()
    previous_code = previous.code if previous else None
    now = datetime.datetime.now(datetime.UTC)
    period_days = 3650 if target_plan.code == "FREE" else (365 if interval == "YEARLY" else 30)
    sub.plan_id = target_plan.id
    sub.status = "ACTIVE"
    sub.billing_interval = interval
    sub.unit_amount_minor_units = target_plan.price_minor_units or 0
    sub.cancel_at_period_end = False
    sub.cancelled_at = None
    sub.trial_ends_at = None
    sub.current_period_start = now.isoformat()
    sub.current_period_end = (now + datetime.timedelta(days=period_days)).isoformat()
    sub.updated_at = now.isoformat()
    db.add(models.AuditLog(
        id=secrets.token_hex(8),
        userId=context.user.id,
        organizationId=context.organization.id,
        action="UPDATE_ORGANIZATION_PLAN",
        details=f"org={org_id} {(previous_code or '?')}->{target_plan.code} {interval}",
        before_json={"plan_code": previous_code},
        after_json={"plan_code": target_plan.code, "billing_interval": interval},
        timestamp=now.isoformat(),
    ))
    db.commit()
    return {
        "ok": True,
        "organization_id": org_id,
        "plan_code": target_plan.code,
        "previous_plan_code": previous_code,
        "billing_interval": interval,
    }


@router.get("/audit-logs", response_model=List[AdminAuditLogOut])
def list_platform_audit_logs(
    action: Optional[str] = Query(default=None, max_length=80),
    limit: int = Query(default=100, ge=1, le=300),
    db: Session = Depends(get_db),
    context: TenantContext = Depends(get_tenant_context),
):
    _require_global_admin(context)
    query = db.query(models.AuditLog)
    if action:
        query = query.filter(models.AuditLog.action.ilike(f"%{action.strip()}%"))
    rows = query.order_by(models.AuditLog.timestamp.desc()).limit(limit).all()
    user_ids = {row.userId for row in rows if row.userId}
    names = {}
    if user_ids:
        for user in db.query(models.User).filter(models.User.id.in_(user_ids)).all():
            names[user.id] = user.username
    return [
        AdminAuditLogOut(
            id=row.id,
            user_id=row.userId,
            username=names.get(row.userId) if row.userId else None,
            organization_id=row.organizationId,
            action=row.action,
            details=row.details,
            ip_address=row.ip_address,
            timestamp=row.timestamp,
        )
        for row in rows
    ]


@router.get("/leads", response_model=List[MarketingLeadOut])
def list_marketing_leads(
    q: Optional[str] = Query(default=None, max_length=120),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
    context: TenantContext = Depends(get_tenant_context),
):
    _require_global_admin(context)
    query = db.query(models.MarketingLead)
    next_status = (status_filter or "").upper()
    if next_status in LEAD_STATUSES:
        query = query.filter(models.MarketingLead.status == next_status)
    needle = (q or "").strip()
    if needle:
        like = f"%{needle}%"
        query = query.filter(or_(
            models.MarketingLead.name.ilike(like),
            models.MarketingLead.email.ilike(like),
            models.MarketingLead.organization.ilike(like),
        ))
    rows = query.order_by(models.MarketingLead.created_at.desc()).limit(200).all()
    return [_lead_out(row) for row in rows]


@router.patch("/leads/{lead_id}", response_model=MarketingLeadOut)
def update_marketing_lead(
    lead_id: str,
    body: MarketingLeadStatusUpdate,
    db: Session = Depends(get_db),
    context: TenantContext = Depends(get_tenant_context),
):
    _require_global_admin(context)
    next_status = (body.status or "").upper()
    if next_status not in LEAD_STATUSES:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid lead status")
    row = db.query(models.MarketingLead).filter(models.MarketingLead.id == lead_id).first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lead not found")
    from ..services.sanitization import sanitize_text
    previous = row.status
    row.status = next_status
    if body.notes is not None:
        row.notes = sanitize_text(body.notes).strip()[:2000] or None
    row.updated_at = datetime.datetime.now(datetime.UTC).isoformat()
    db.add(models.AuditLog(
        id=secrets.token_hex(8),
        userId=context.user.id,
        action="MARKETING_LEAD_STATUS",
        details=f"lead={lead_id} {previous}->{next_status}",
        timestamp=row.updated_at,
    ))
    db.commit()
    db.refresh(row)
    return _lead_out(row)