from app.services.ai_service import analyze_research_title_ai
from app.services.preregistration import protocol_hash

from app.tests.test_analyzer import _create_tenant
from app.db import SessionLocal
from app.main import app
from fastapi.testclient import TestClient


def _login():
    db = SessionLocal()
    try:
        user, org = _create_tenant(db, "plan-enterprise")
        username, org_id = user.username, org.id
    finally:
        db.close()
    client = TestClient(app)
    assert client.post("/api/auth/login", json={"username": username, "password": "Password123!"}).status_code == 200
    client.headers["X-Organization-Id"] = org_id
    return client


PROJECT = {
    "titleAr": "أثر التعلم النشط", "titleEn": "Effect of active learning", "studyDesign": "descriptive",
    "variables": [], "questions": [], "hypotheses": [],
    "sampleSettings": {"populationSize": 100, "marginOfError": 0.05, "confidenceLevel": 0.95,
                       "expectedPower": 0.8, "expectedEffectSize": 1.0,
                       "expectedAttritionRate": 0.0, "groupsCount": 2},
}
FORGED = {"preRegistrationHash": "sha256-forged", "preRegistrationLockedAt": "2000-01-01T00:00:00Z",
          "preRegistrationHistory": []}


def test_only_the_server_writes_preregistration(db_session):
    client = _login()
    created = client.post("/api/projects", json={**PROJECT, **FORGED})
    assert created.status_code == 200, created.text
    assert created.json()["preRegistrationHash"] is None
    url = f"/api/projects/{created.json()['id']}"

    locked = client.post(f"{url}/preregistration").json()
    digest = locked["preRegistrationHash"]
    [revision] = locked["preRegistrationHistory"]
    assert revision["hash"] == digest == protocol_hash(revision["protocolSnapshot"])

    edited = client.put(url, json={**PROJECT, "titleEn": "Changed after lock", **FORGED}).json()
    assert edited["preRegistrationHash"] == digest
    assert edited["preRegistrationLockedAt"] == locked["preRegistrationLockedAt"]
    assert edited["preRegistrationHistory"] == [revision]

    amended = client.post(f"{url}/preregistration").json()
    assert amended["preRegistrationHash"] != digest
    assert amended["preRegistrationHistory"][0] == revision
    assert len(amended["preRegistrationHistory"]) == 2
    # Registering an unchanged protocol adds nothing.
    again = client.post(f"{url}/preregistration").json()
    assert len(again["preRegistrationHistory"]) == 2


def test_stale_save_is_refused(db_session):
    client = _login()
    created = client.post("/api/projects", json=PROJECT).json()
    url = f"/api/projects/{created['id']}"

    first = client.put(url, json={**PROJECT, "titleEn": "Mine", "baseVersion": created["version"]})
    assert first.status_code == 200, first.text
    stale = client.put(url, json={**PROJECT, "titleEn": "Theirs", "baseVersion": created["version"]})
    assert stale.status_code == 409
    assert client.get(url).json()["titleEn"] == "Mine"
    again = client.put(url, json={**PROJECT, "baseVersion": first.json()["version"]})
    assert again.status_code == 200


def test_title_analyzer_keeps_academic_words(db_session, monkeypatch):
    from app.config import settings
    monkeypatch.setattr(settings, "GEMINI_API_KEY", "")
    result = analyze_research_title_ai("Effect of differentiated instruction on dropout rates among students")
    assert result.independentVariables == ["differentiated instruction"]
    assert result.dependentVariables == ["dropout rates"]
