"""
Phase 03 (Admin) — Platform settings, feature flags, and system status.

Global admin role (SystemAdmin) can read/update platform settings; regular
researchers are denied.
"""
import uuid
import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.db import Base, engine, SessionLocal
from app.models import (
    User, Organization, OrganizationMembership, Plan, Subscription,
    PlatformSetting
)
from app.routers.auth import hash_password
from app.services.billing.bootstrap import ensure_plans_and_pricing_seeded

client = TestClient(app)


@pytest.fixture(autouse=True)
def setup_db():
    Base.metadata.create_all(bind=engine)
    yield


def create_test_tenant(db, username: str, org_id: str, role: str = "RESEARCHER", user_role: str = "RESEARCHER"):
    user_email = f"{username}@test-univ.edu"
    user = db.query(User).filter(User.username == username).first()
    if not user:
        user = User(
            id=f"usr-{username}",
            username=username,
            email=user_email,
            hashed_password=hash_password("Password123!"),
            role=user_role,
            created_at="2026-08-22T00:00:00Z"
        )
        db.add(user)

    org = db.query(Organization).filter(Organization.id == org_id).first()
    if not org:
        org = Organization(
            id=org_id,
            name=f"University {org_id}",
            slug=f"slug-{org_id}",
            organization_type="UNIVERSITY",
            status="ACTIVE",
            owner_user_id=user.id,
            default_language="ar",
            data_region="sa",
            created_at="2026-08-22T00:00:00Z"
        )
        db.add(org)

    membership = db.query(OrganizationMembership).filter(
        OrganizationMembership.organization_id == org_id,
        OrganizationMembership.user_id == user.id
    ).first()
    if not membership:
        membership = OrganizationMembership(
            id=f"mbr-{username}",
            organization_id=org.id,
            user_id=user.id,
            role=role,
            status="ACTIVE",
            created_at="2026-08-22T00:00:00Z"
        )
        db.add(membership)

    plan = db.query(Plan).filter(Plan.id == "pln-free").first()
    if not plan:
        plan = Plan(
            id="pln-free",
            code="FREE",
            name="Free Plan",
            name_ar="الخطة المجانية",
            name_en="Free Plan",
            billing_interval="MONTHLY",
            price=0,
            price_minor_units=0,
            currency="SAR",
            features_json={},
            limits_json={"max_projects": 100},
            created_at="2026-08-22T00:00:00Z",
            updated_at="2026-08-22T00:00:00Z"
        )
        db.add(plan)

    sub = db.query(Subscription).filter(Subscription.organization_id == org_id).first()
    if not sub:
        sub = Subscription(
            id=f"sub-{username}",
            organization_id=org.id,
            plan_id=plan.id,
            status="ACTIVE",
            provider="MOCK",
            current_period_start="2026-08-22T00:00:00Z",
            current_period_end="2027-08-22T00:00:00Z",
            created_at="2026-08-22T00:00:00Z",
            updated_at="2026-08-22T00:00:00Z"
        )
        db.add(sub)

    db.commit()
    return user, org


def get_auth_headers(username, org_id):
    res = client.post("/api/auth/login", json={"username": username, "password": "Password123!"})
    assert res.status_code == 200, res.text
    token = res.json()["token"]
    return {"Authorization": f"Bearer {token}", "X-Organization-ID": org_id}


def test_regular_user_denied_admin_settings():
    db = SessionLocal()
    suffix = uuid.uuid4().hex[:6]
    ensure_plans_and_pricing_seeded(db)
    user, org = create_test_tenant(db, f"reg_{suffix}", f"org-reg-{suffix}", role="RESEARCHER")
    org_id = org.id
    db.close()
    headers = get_auth_headers(f"reg_{suffix}", org_id)
    res = client.get("/api/admin/settings", headers=headers)
    assert res.status_code == 403
    res2 = client.get("/api/admin/status", headers=headers)
    assert res2.status_code == 403


def test_signed_in_researcher_can_read_feature_flags():
    db = SessionLocal()
    suffix = uuid.uuid4().hex[:6]
    ensure_plans_and_pricing_seeded(db)
    user, org = create_test_tenant(db, f"flg_{suffix}", f"org-flg-{suffix}", role="RESEARCHER")
    org_id = org.id
    db.close()
    headers = get_auth_headers(f"flg_{suffix}", org_id)
    res = client.get("/api/admin/feature-flags", headers=headers)
    assert res.status_code == 200
    body = res.json()
    assert "feature_flags" in body
    assert isinstance(body["feature_flags"], dict)
    anonymous = TestClient(app)
    denied = anonymous.get("/api/admin/feature-flags")
    assert denied.status_code in (401, 403)


def test_global_admin_reads_defaults_and_status():
    db = SessionLocal()
    suffix = uuid.uuid4().hex[:6]
    ensure_plans_and_pricing_seeded(db)
    user, org = create_test_tenant(
        db, f"adm_{suffix}", f"org-adm-{suffix}",
        role="RESEARCHER", user_role="SystemAdmin"
    )
    org_id = org.id
    db.close()
    headers = get_auth_headers(f"adm_{suffix}", org_id)

    res = client.get("/api/admin/settings", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert data["settings"]["platform.title_ar"] == "منصة بصيرة للبحث العلمي"
    assert data["settings"]["platform.title_en"] == "Baseerah Academic Suite"
    assert data["settings"]["platform.contact_email"] == "info@ehaastore.com"
    assert data["settings"]["platform.contact_phone"] == "0566007625"

    status = client.get("/api/admin/status", headers=headers)
    assert status.status_code == 200
    body = status.json()
    assert body["version"] == "3.0.0"
    assert body["database"] == "ready"
    assert body["counts"]["organizations"] >= 1


def test_global_admin_updates_settings_and_feature_flags():
    db = SessionLocal()
    suffix = uuid.uuid4().hex[:6]
    ensure_plans_and_pricing_seeded(db)
    user, org = create_test_tenant(
        db, f"adm2_{suffix}", f"org-adm2-{suffix}",
        role="RESEARCHER", user_role="SystemAdmin"
    )
    org_id = org.id
    db.close()
    headers = get_auth_headers(f"adm2_{suffix}", org_id)

    res = client.put("/api/admin/settings", json={
        "settings": {
            "platform.title_ar": "منصة بصيرة V3",
            "platform.maintenance_mode": True,
            "feature_flag.DYNAMIC_DASHBOARD": True,
        }
    }, headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert data["settings"]["platform.title_ar"] == "منصة بصيرة V3"
    assert data["settings"]["platform.maintenance_mode"] is True
    assert data["feature_flags"]["DYNAMIC_DASHBOARD"] is True

    # Verify persistence
    res2 = client.get("/api/admin/settings", headers=headers)
    assert res2.json()["settings"]["platform.title_ar"] == "منصة بصيرة V3"
    assert res2.json()["feature_flags"]["DYNAMIC_DASHBOARD"] is True

    # DB row exists
    db2 = SessionLocal()
    row = db2.query(PlatformSetting).filter(PlatformSetting.key == "platform.maintenance_mode").first()
    assert row is not None
    db2.close()

    reset = client.put("/api/admin/settings", json={
        "settings": {"platform.maintenance_mode": False}
    }, headers=headers)
    assert reset.status_code == 200


def test_global_admin_rejects_unknown_settings():
    db = SessionLocal()
    suffix = uuid.uuid4().hex[:6]
    ensure_plans_and_pricing_seeded(db)
    _user, org = create_test_tenant(
        db, f"adm4_{suffix}", f"org-adm4-{suffix}",
        role="RESEARCHER", user_role="SystemAdmin"
    )
    org_id = org.id
    db.close()
    headers = get_auth_headers(f"adm4_{suffix}", org_id)

    res = client.put("/api/admin/settings", json={
        "settings": {"arbitrary.secret": "injected"}
    }, headers=headers)
    assert res.status_code == 400
    assert "Unknown settings" in res.json()["detail"]

    bad_email = client.put("/api/admin/settings", json={
        "settings": {"platform.contact_email": "not-an-email"}
    }, headers=headers)
    assert bad_email.status_code == 400


def test_admin_update_audited():
    """Settings updates are recorded as audit events for accountability."""
    db = SessionLocal()
    suffix = uuid.uuid4().hex[:6]
    ensure_plans_and_pricing_seeded(db)
    user, org = create_test_tenant(
        db, f"adm3_{suffix}", f"org-adm3-{suffix}",
        role="RESEARCHER", user_role="SystemAdmin"
    )
    org_id = org.id
    db.close()
    headers = get_auth_headers(f"adm3_{suffix}", org_id)

    res = client.put("/api/admin/settings", json={
        "settings": {"platform.title_en": "Baseerah v3 Admin"}
    }, headers=headers)
    assert res.status_code == 200
    from app.models import AuditLog
    db2 = SessionLocal()
    logged = db2.query(AuditLog).filter(AuditLog.action == "UPDATE_PLATFORM_SETTINGS").count()
    db2.close()
    assert logged >= 1


def test_admin_can_list_users_and_audit_logs():
    db = SessionLocal()
    suffix = uuid.uuid4().hex[:6]
    ensure_plans_and_pricing_seeded(db)
    _admin, org = create_test_tenant(
        db, f"adm_users_{suffix}", f"org-adm-users-{suffix}",
        role="RESEARCHER", user_role="SystemAdmin"
    )
    create_test_tenant(db, f"res_users_{suffix}", f"org-res-users-{suffix}", role="RESEARCHER")
    org_id = org.id
    db.close()
    admin_headers = get_auth_headers(f"adm_users_{suffix}", org_id)
    researcher_headers = get_auth_headers(f"res_users_{suffix}", f"org-res-users-{suffix}")

    denied = client.get("/api/admin/users", headers=researcher_headers)
    assert denied.status_code == 403

    users = client.get("/api/admin/users", headers=admin_headers)
    assert users.status_code == 200
    body = users.json()
    assert isinstance(body, list)
    assert any(row["username"] == f"res_users_{suffix}" for row in body)
    assert all("hashed_password" not in row for row in body)

    logs = client.get("/api/admin/audit-logs", headers=admin_headers)
    assert logs.status_code == 200
    assert isinstance(logs.json(), list)

    filtered = client.get("/api/admin/leads", params={"status": "NEW"}, headers=admin_headers)
    assert filtered.status_code == 200


def test_maintenance_mode_blocks_non_admin_api():
    db = SessionLocal()
    suffix = uuid.uuid4().hex[:6]
    ensure_plans_and_pricing_seeded(db)
    _admin, admin_org = create_test_tenant(
        db, f"adm_maint_{suffix}", f"org-adm-maint-{suffix}",
        role="RESEARCHER", user_role="SystemAdmin"
    )
    _res, res_org = create_test_tenant(db, f"res_maint_{suffix}", f"org-res-maint-{suffix}")
    admin_org_id = admin_org.id
    res_org_id = res_org.id
    db.close()
    admin_headers = get_auth_headers(f"adm_maint_{suffix}", admin_org_id)
    researcher_headers = get_auth_headers(f"res_maint_{suffix}", res_org_id)

    on = client.put("/api/admin/settings", json={
        "settings": {"platform.maintenance_mode": True}
    }, headers=admin_headers)
    assert on.status_code == 200

    blocked = client.get("/api/organizations", headers=researcher_headers)
    assert blocked.status_code == 503
    assert blocked.json()["detail"] == "MAINTENANCE"

    still_admin = client.get("/api/admin/settings", headers=admin_headers)
    assert still_admin.status_code == 200

    off = client.put("/api/admin/settings", json={
        "settings": {"platform.maintenance_mode": False}
    }, headers=admin_headers)
    assert off.status_code == 200
    restored = client.get("/api/organizations", headers=researcher_headers)
    assert restored.status_code == 200


def test_admin_can_list_and_suspend_organizations():
    db = SessionLocal()
    suffix = uuid.uuid4().hex[:6]
    ensure_plans_and_pricing_seeded(db)
    _admin, admin_org = create_test_tenant(
        db, f"adm_orgs_{suffix}", f"org-adm-orgs-{suffix}",
        role="RESEARCHER", user_role="SystemAdmin"
    )
    _res, res_org = create_test_tenant(db, f"res_orgs_{suffix}", f"org-res-orgs-{suffix}")
    admin_org_id = admin_org.id
    res_org_id = res_org.id
    db.close()
    admin_headers = get_auth_headers(f"adm_orgs_{suffix}", admin_org_id)
    researcher_headers = get_auth_headers(f"res_orgs_{suffix}", res_org_id)

    denied = client.get("/api/admin/organizations", headers=researcher_headers)
    assert denied.status_code == 403

    listed = client.get("/api/admin/organizations", headers=admin_headers)
    assert listed.status_code == 200
    body = listed.json()
    assert any(row["id"] == res_org_id for row in body)
    assert all("hashed_password" not in row for row in body)

    own = client.patch(
        f"/api/admin/organizations/{admin_org_id}/status",
        json={"status": "SUSPENDED"},
        headers=admin_headers,
    )
    assert own.status_code == 400

    suspended = client.patch(
        f"/api/admin/organizations/{res_org_id}/status",
        json={"status": "SUSPENDED"},
        headers=admin_headers,
    )
    assert suspended.status_code == 200
    blocked = client.get("/api/organizations/active", headers=researcher_headers)
    assert blocked.status_code == 403

    restored = client.patch(
        f"/api/admin/organizations/{res_org_id}/status",
        json={"status": "ACTIVE"},
        headers=admin_headers,
    )
    assert restored.status_code == 200
    ok = client.get("/api/organizations/active", headers=researcher_headers)
    assert ok.status_code == 200


def test_admin_can_change_another_organization_plan():
    db = SessionLocal()
    suffix = uuid.uuid4().hex[:6]
    ensure_plans_and_pricing_seeded(db)
    _admin, admin_org = create_test_tenant(
        db, f"adm_plan_{suffix}", f"org-adm-plan-{suffix}",
        role="RESEARCHER", user_role="SystemAdmin"
    )
    _res, res_org = create_test_tenant(db, f"res_plan_{suffix}", f"org-res-plan-{suffix}")
    admin_org_id = admin_org.id
    res_org_id = res_org.id
    db.close()
    admin_headers = get_auth_headers(f"adm_plan_{suffix}", admin_org_id)
    researcher_headers = get_auth_headers(f"res_plan_{suffix}", res_org_id)

    denied = client.post(
        f"/api/admin/organizations/{res_org_id}/plan",
        json={"plan_code": "STARTER"},
        headers=researcher_headers,
    )
    assert denied.status_code == 403

    own = client.post(
        f"/api/admin/organizations/{admin_org_id}/plan",
        json={"plan_code": "STARTER"},
        headers=admin_headers,
    )
    assert own.status_code == 400

    changed = client.post(
        f"/api/admin/organizations/{res_org_id}/plan",
        json={"plan_code": "STARTER", "billing_interval": "MONTHLY"},
        headers=admin_headers,
    )
    assert changed.status_code == 200, changed.text
    assert changed.json()["plan_code"] == "STARTER"

    detail = client.get(f"/api/admin/organizations/{res_org_id}", headers=admin_headers)
    assert detail.status_code == 200
    assert detail.json()["plan_code"] == "STARTER"


def test_admin_account_360_and_revoke_sessions():
    db = SessionLocal()
    suffix = uuid.uuid4().hex[:6]
    ensure_plans_and_pricing_seeded(db)
    _admin, admin_org = create_test_tenant(
        db, f"adm_360_{suffix}", f"org-adm-360-{suffix}",
        role="RESEARCHER", user_role="SystemAdmin"
    )
    target, res_org = create_test_tenant(db, f"res_360_{suffix}", f"org-res-360-{suffix}")
    admin_org_id = admin_org.id
    admin_user_id = _admin.id
    target_id = target.id
    res_org_id = res_org.id
    db.close()
    admin_headers = get_auth_headers(f"adm_360_{suffix}", admin_org_id)
    researcher_headers = get_auth_headers(f"res_360_{suffix}", res_org_id)

    denied = client.get(f"/api/admin/users/{target_id}", headers=researcher_headers)
    assert denied.status_code == 403

    detail = client.get(f"/api/admin/users/{target_id}", headers=admin_headers)
    assert detail.status_code == 200
    body = detail.json()
    assert body["username"] == f"res_360_{suffix}"
    assert "hashed_password" not in body
    assert any(row["organization_id"] == res_org_id for row in body["memberships"])
    assert "last_login_at" in body
    assert body["session_count"] >= 1

    org_detail = client.get(f"/api/admin/organizations/{res_org_id}", headers=admin_headers)
    assert org_detail.status_code == 200
    org_body = org_detail.json()
    assert org_body["id"] == res_org_id
    assert "usage" in org_body
    assert isinstance(org_body["members"], list)

    revoked = client.post(f"/api/admin/users/{target_id}/revoke-sessions", headers=admin_headers)
    assert revoked.status_code == 200
    assert revoked.json()["ok"] is True

    own = client.post(f"/api/admin/users/{admin_user_id}/revoke-sessions", headers=admin_headers)
    assert own.status_code == 400


def test_free_plan_blocks_peer_review_and_promotion_writes():
    db = SessionLocal()
    suffix = uuid.uuid4().hex[:6]
    ensure_plans_and_pricing_seeded(db)
    user, org = create_test_tenant(db, f"free_feat_{suffix}", f"org-free-feat-{suffix}", role="OWNER")
    org_id = org.id
    db.close()
    headers = get_auth_headers(f"free_feat_{suffix}", org_id)

    review = client.post("/api/peer-reviews/cases", json={
        "title_ar": "دراسة",
        "title_en": "Study",
    }, headers=headers)
    assert review.status_code == 403
    assert "FEATURE_NOT_INCLUDED" in review.json()["detail"]

    promo = client.post("/api/promotions/applications", json={
        "target_rank": "ASSOCIATE_PROFESSOR",
    }, headers=headers)
    assert promo.status_code == 403
    assert "FEATURE_NOT_INCLUDED" in promo.json()["detail"]