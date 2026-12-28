"""In-memory per-key sliding-window rate limiter for public AI endpoints."""

from __future__ import annotations

import math
import threading
import time
from collections import OrderedDict, deque


class SlidingWindowRateLimiter:
    """Allow a fixed number of requests per key in a rolling time window."""

    def __init__(
        self,
        limit: int,
        window_seconds: int = 60,
        max_keys: int = 10000,
    ):
        self.limit = max(1, int(limit))
        self.window_seconds = max(1, int(window_seconds))
        self.max_keys = max(1, int(max_keys))
        self._events: OrderedDict[str, deque[float]] = OrderedDict()
        self._lock = threading.Lock()

    def check(self, key: str, now: float | None = None) -> tuple[bool, int]:
        """Return (allowed, retry_after_seconds)."""
        timestamp = time.monotonic() if now is None else float(now)
        safe_key = (key or "unknown").strip() or "unknown"

        with self._lock:
            events = self._events.get(safe_key)
            if events is None:
                events = deque()
                self._events[safe_key] = events

            cutoff = timestamp - self.window_seconds
            while events and events[0] <= cutoff:
                events.popleft()

            if len(events) >= self.limit:
                retry_after = max(
                    1,
                    int(math.ceil(events[0] + self.window_seconds - timestamp)),
                )
                self._events.move_to_end(safe_key)
                return False, retry_after

            events.append(timestamp)
            self._events.move_to_end(safe_key)
            self._prune(now=timestamp, keep_key=safe_key)
            return True, 0

    def _prune(self, now: float, keep_key: str | None = None) -> None:
        if len(self._events) <= self.max_keys:
            return
        cutoff = now - self.window_seconds
        for key in list(self._events.keys()):
            events = self._events[key]
            while events and events[0] <= cutoff:
                events.popleft()
            if not events:
                del self._events[key]
        # If every tracked key is still active, drop the oldest keys so the
        # table stays bounded. Keep the key that is being checked now.
        while len(self._events) > self.max_keys:
            oldest = next(iter(self._events))
            if oldest == keep_key and len(self._events) > 1:
                self._events.move_to_end(oldest)
                oldest = next(iter(self._events))
            self._events.pop(oldest, None)
