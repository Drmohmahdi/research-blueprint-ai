"""Periodic outbox dispatch, running inside the API process."""
import asyncio
import contextlib
import logging
import os

from ...db import SessionLocal
from .dispatcher import EventDispatcher

logger = logging.getLogger(__name__)


def interval_seconds() -> float:
    """NOTIFICATION_WORKER_INTERVAL_SECONDS, 30 by default; 0 turns the worker off.
    Tests dispatch explicitly, so the worker stays off under pytest."""
    if os.getenv("TESTING") == "True":
        return 0
    return float(os.getenv("NOTIFICATION_WORKER_INTERVAL_SECONDS", "30"))


def dispatch_once() -> int:
    with SessionLocal() as db:
        return EventDispatcher.process_pending_events(db)


async def _run(interval: float) -> None:
    while True:
        try:
            await asyncio.to_thread(dispatch_once)
        except Exception:
            logger.exception("Notification worker: dispatch failed; retrying at the next tick")
        await asyncio.sleep(interval)


@contextlib.asynccontextmanager
async def notification_worker(_app):
    interval = interval_seconds()
    task = asyncio.create_task(_run(interval)) if interval > 0 else None
    try:
        yield
    finally:
        if task:
            task.cancel()
            with contextlib.suppress(asyncio.CancelledError):
                await task
