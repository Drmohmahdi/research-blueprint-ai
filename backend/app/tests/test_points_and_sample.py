from types import SimpleNamespace

from app import schemas
from app.services.promotion_evaluator import compute_evidence_points
from app.services.stats_service import planned_sample_size


def asset(metadata, asset_type="JOURNAL_PAPER", contributors=()):
    return SimpleNamespace(metadata_json=metadata, asset_type=asset_type, owner_user_id="me",
                           contributors=list(contributors))


def author(user_id, order):
    return SimpleNamespace(user_id=user_id, author_order=order, is_corresponding_author=False)


def test_unranked_journal_paper_earns_nothing():
    assert compute_evidence_points(asset({})) == 0
    assert compute_evidence_points(asset({"journal_rank": "Q1", "author_role": "sole"})) == 20
    assert compute_evidence_points(asset({}, asset_type="BOOK")) == 5


def test_another_authors_first_place_does_not_count_for_the_owner():
    third = [author("other", 1), author("me", 3)]
    assert compute_evidence_points(asset({"journal_rank": "Q1"}, contributors=third)) == 10
    assert compute_evidence_points(asset({"journal_rank": "Q1"}, contributors=[author("other", 1)])) == 10
    assert compute_evidence_points(asset({"journal_rank": "Q1"}, contributors=[author("me", 1), author("other", 2)])) == 15


def test_sample_is_not_the_population():
    settings = {"populationSize": 1200, "marginOfError": 0.05, "expectedPower": 0.8,
                "expectedEffectSize": 0.5, "expectedAttritionRate": 0.15}
    assert planned_sample_size(settings, "quasi_experimental_pre_post") == 152
    assert planned_sample_size({**settings, "plannedSampleSize": 90}, "descriptive") == 90


def test_unset_planned_sample_is_not_serialized():
    assert "plannedSampleSize" not in schemas.SampleSettingsSchema().model_dump()
    assert schemas.SampleSettingsSchema(plannedSampleSize=90).model_dump()["plannedSampleSize"] == 90
