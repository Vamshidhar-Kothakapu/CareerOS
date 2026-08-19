"""
Minimal in-memory rate limiter, used to slow brute-force attempts on
/auth/login.

This is intentionally dependency-free and good enough for a single
process. If you deploy with multiple workers/instances, each process
gets its own counters — swap this module for a shared store (e.g.
Redis, or the `slowapi` package) before relying on it in that setup.
"""
import time
from collections import defaultdict
from threading import Lock

from fastapi import HTTPException, status

MAX_ATTEMPTS = 5
WINDOW_SECONDS = 15 * 60  # 15 minutes

_lock = Lock()
_failed_attempts: dict[str, list[float]] = defaultdict(list)


def _prune(key: str, now: float) -> None:
    _failed_attempts[key] = [t for t in _failed_attempts[key] if now - t < WINDOW_SECONDS]
    if not _failed_attempts[key]:
        _failed_attempts.pop(key, None)


def check_rate_limit(key: str) -> None:
    """Call before checking credentials. Raises 429 if `key` is locked out."""
    now = time.time()
    with _lock:
        _prune(key, now)
        if len(_failed_attempts.get(key, [])) >= MAX_ATTEMPTS:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many login attempts. Please wait a few minutes and try again.",
            )


def record_failed_attempt(key: str) -> None:
    now = time.time()
    with _lock:
        _prune(key, now)
        _failed_attempts[key].append(now)


def reset_attempts(key: str) -> None:
    with _lock:
        _failed_attempts.pop(key, None)
