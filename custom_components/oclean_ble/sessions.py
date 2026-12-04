"""Verified Elite D session data, keyed by the start time reported by the brush."""

import time
from collections import Counter
from datetime import datetime, timedelta
from typing import Any

from .const import (
    DATA_LAST_BRUSH_DURATION as DURATION,
)
from .const import (
    DATA_LAST_BRUSH_DURATION_SCHEDULED as PLAN,
)
from .const import (
    DATA_LAST_BRUSH_TIME as START,
)

#: Tolerance for session timestamps ahead of the HA clock (device clock drift,
#: timezone handling). Anything beyond this is a mis-parsed record (issue #172).
MAX_SESSION_TS_FUTURE_SKEW_S = 86400


def plausible_session_ts(ts: Any, now: float | None = None) -> bool:
    """Return False when *ts* lies more than a day in the future.

    Missing/zero timestamps count as plausible (they simply carry no session);
    non-numeric values (e.g. a hand-edited store) count as implausible.
    """
    if not ts:
        return True
    if isinstance(ts, bool) or not isinstance(ts, int | float):
        return False
    if now is None:
        now = time.time()
    return ts <= now + MAX_SESSION_TS_FUTURE_SKEW_S


def clear_padded_areas(session: dict) -> None:
    """Remove metrics computed from 0xff padding by pre-1.5 parsers."""
    areas = session.get("last_brush_areas")
    if isinstance(areas, dict) and 255 in areas.values():
        for key in (
            "last_brush_areas",
            "last_brush_coverage",
            "last_brush_gesture_code",
            "last_brush_gesture_array",
            "last_brush_power_array",
        ):
            session.pop(key, None)


def normalize_duration(record: dict[str, Any]) -> None:
    source = record.get("duration_source")
    if source in ("measured", "measured_inline"):
        return
    duration = record.pop(DURATION, None)
    if source == "inline":
        valid = record.pop("inline_valid_s", 0)
        if duration:
            record[PLAN] = duration
        if valid > 0 and (not duration or valid <= duration):
            record[DURATION] = valid
            record["duration_source"] = "measured_inline"


def merge_session(old: dict, incoming: dict) -> dict:
    """Keep the first complete record. Fill gaps if a later packet adds data."""
    if incoming.get("duration_source") == "measured" and old.get("duration_source") != "measured":
        return {**old, **incoming}
    if incoming.get("duration_source") == "measured_inline" and old.get("duration_source") not in (
        "measured",
        "measured_inline",
    ):
        return {**old, **incoming}
    return {**incoming, **old}


class SessionHistory:
    def __init__(self) -> None:
        self.records: dict[int, dict] = {}
        self.pending_hours: set[int] = set()
        self.archived_before = 0
        # Only duration frequencies survive pruning. They can be recounted if
        # the minimum wash duration changes, without storing personal timestamps.
        self.archived_durations: Counter[int] = Counter()

    def restore(self, stored: dict) -> None:
        self.records = {}
        for session in stored.get("sessions", []):
            ts = session.get(START)
            if ts and plausible_session_ts(ts):
                clear_padded_areas(session)
                self.records[ts] = session
        known_hours = {ts // 3600 for ts in self.records}
        self.pending_hours = known_hours.intersection(stored.get("pending_hours", []))
        self.archived_before = stored.get("archived_before", 0)
        self.archived_durations = Counter({
            int(duration): count for duration, count in stored.get("archived_durations", {}).items()
            if str(duration).isdigit() and isinstance(count, int) and count > 0
        })

    def update(self, sessions: list[dict]) -> None:
        for record in sessions:
            ts = record.get(START)
            if not ts or (ts < self.archived_before and ts not in self.records):
                continue
            old = self.records.get(ts, {})
            merged = merge_session(old, record)
            if merged != old:
                self.records[ts] = merged
                self.pending_hours.add(ts // 3600)

    def for_export(self) -> list[dict]:
        return [record for ts, record in self.records.items() if ts // 3600 in self.pending_hours]

    def prune(self, now: datetime, minimum: int) -> None:
        """Keep 90 days, outstanding recorder work and the latest qualified wash's hour."""
        cutoff = (int(now.timestamp()) // 3600 - 90 * 24) * 3600
        last = max((ts for ts, s in self.records.items() if s.get(DURATION, 0) >= minimum), default=0)
        keep_hours = self.pending_hours | {last // 3600}
        removed = [ts for ts in self.records if ts < cutoff and ts // 3600 not in keep_hours]
        for ts in removed:
            duration = self.records.pop(ts).get(DURATION)
            if duration:
                self.archived_durations[duration] += 1
        if removed:
            self.archived_before = max(self.archived_before, cutoff)

    def frequency(self, now: datetime, minimum: int) -> dict:
        """Count distinct qualified sessions using HA's local calendar dates."""
        today = now.date()
        end = now.timestamp()
        start = (now - timedelta(days=29)).replace(hour=0, minute=0, second=0, microsecond=0).timestamp()
        total = sum(n for duration, n in self.archived_durations.items() if duration >= minimum)
        days: Counter = Counter()
        for ts, record in self.records.items():
            if ts > end or (record.get(DURATION) or 0) < minimum:
                continue
            total += 1
            if ts >= start:
                days[datetime.fromtimestamp(ts, now.tzinfo).date()] += 1
        week = {day.isoformat(): days[day] for day in (today - timedelta(days=i) for i in range(6, -1, -1))}
        return {
            "total": total, "days": week,
            "count_7d": sum(week.values()), "active_7d": sum(bool(n) for n in week.values()),
            "count_30d": sum(days.values()), "active_30d": len(days),
            "minimum_seconds": minimum,
        }

    def summary(self, now: datetime, minimum: int) -> dict:
        midnight = now.replace(hour=0, minute=0, second=0, microsecond=0).timestamp()
        today = [s for ts, s in self.records.items() if midnight <= ts <= now.timestamp()]
        washes = [s[DURATION] for s in today if s.get(DURATION, 0) >= minimum]
        latest = max(
            (ts for ts, s in self.records.items() if ts <= now.timestamp() and s.get(DURATION, 0) >= minimum),
            default=None,
        )
        return {
            "count": len(washes),
            "seconds": sum(washes),
            "short_runs": sum(0 < s.get(DURATION, 0) < minimum for s in today),
            "unmeasured_runs": sum(DURATION not in s for s in today),
            "last_wash": self.records.get(latest),
            "minimum_seconds": minimum,
        }
