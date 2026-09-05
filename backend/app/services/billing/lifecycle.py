"""Lazy subscription transitions — no cron required.

Applies when a request next loads the tenant subscription:
- cancel_at_period_end whose period has ended → FREE + ACTIVE
- TRIALING whose trial_ends_at has passed → FREE + ACTIVE
"""
from __future__ import annotations

import datetime
from typing import Optional

from sqlalchemy.orm import Session

from ... import models


def parse_iso(value: Optional[str]) -> Optional[datetime.datetime]:
    if not value:
        return None
    text = value.strip()
    if text.endswith("Z"):
        text = text[:-1] + "+00:00"
    try:
        parsed = datetime.datetime.fromisoformat(text)
    except ValueError:
        return None
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=datetime.UTC)
    return parsed.astimezone(datetime.UTC)


def downgrade_subscription_to_free(
    db: Session,
    subscription: models.Subscription,
    now: Optional[datetime.datetime] = None,
) -> bool:
    free = db.query(models.Plan).filter(models.Plan.code == "FREE").first()
    if not free:
        return False
    moment = now or datetime.datetime.now(datetime.UTC)
    subscription.plan_id = free.id
    subscription.status = "ACTIVE"
    subscription.cancel_at_period_end = False
    subscription.cancelled_at = moment.isoformat()
    # Keep trial_ends_at so a used trial cannot restart after downgrade.
    subscription.unit_amount_minor_units = 0
    subscription.billing_interval = "MONTHLY"
    subscription.current_period_start = moment.isoformat()
    subscription.current_period_end = (moment + datetime.timedelta(days=3650)).isoformat()
    subscription.updated_at = moment.isoformat()
    return True


def apply_due_subscription_transitions(db: Session, subscription: models.Subscription) -> bool:
    """Downgrade expired period-end cancels and trials. Returns True if committed."""
    now = datetime.datetime.now(datetime.UTC)
    status = (subscription.status or "").upper()
    period_end = parse_iso(subscription.current_period_end)
    trial_end = parse_iso(subscription.trial_ends_at)
    due = bool(subscription.cancel_at_period_end and period_end and period_end <= now)
    due = due or (status == "TRIALING" and trial_end is not None and trial_end <= now)
    if not due:
        return False
    if not downgrade_subscription_to_free(db, subscription, now):
        return False
    db.commit()
    db.refresh(subscription)
    return True


def should_start_trial(db: Session, subscription: models.Subscription, target_plan: models.Plan) -> bool:
    """First self-serve move from FREE onto a plan that still advertises trial_days.

    Production still requires a verified payment event for paid entitlements.
    """
    from ...config import settings
    if (settings.ENVIRONMENT or "").lower() == "production":
        return False
    days = int(getattr(target_plan, "trial_days", 0) or 0)
    if days <= 0 or subscription.trial_ends_at:
        return False
    current = db.query(models.Plan).filter(models.Plan.id == subscription.plan_id).first()
    code = (current.code if current else "").upper()
    return code in {"FREE", "PERSONAL_FREE"}
