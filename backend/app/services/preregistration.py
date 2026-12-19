"""Server-side protocol fingerprint.

Must stay byte-compatible with src/utils/protocolIntegrity.ts, which recomputes
the hash in the browser to detect edits made after registration.
"""
import hashlib
import json
from typing import Any, Dict

PROTOCOL_KEYS = (
    "id", "titleAr", "titleEn", "descriptionAr", "descriptionEn",
    "problemStatementAr", "problemStatementEn", "studyDesign", "variables",
    "questions", "hypotheses", "sampleSettings", "objectives", "timeline",
    "ethics", "ethicsFeasibilityPlan", "measurementInstruments",
    "hypothesisAnalysisPlans",
)


def _js_numbers(value: Any) -> Any:
    # JSON.stringify writes 50.0 as 50; Python would write 50.0.
    if isinstance(value, float) and value.is_integer():
        return int(value)
    if isinstance(value, dict):
        return {key: _js_numbers(item) for key, item in value.items()}
    if isinstance(value, list):
        return [_js_numbers(item) for item in value]
    return value


def protocol_snapshot(project: Dict[str, Any]) -> Dict[str, Any]:
    return _js_numbers({key: project.get(key) for key in PROTOCOL_KEYS})


def protocol_hash(snapshot: Dict[str, Any]) -> str:
    encoded = json.dumps(snapshot, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    return f"sha256-{hashlib.sha256(encoded).hexdigest()}"
