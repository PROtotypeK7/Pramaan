"""
services/timeline_service.py
USP 3 (part 2) - Probable Forensic Timeline. Builds an ordered sequence
of pipeline events with real timestamps captured during processing.
Never claims exact edit timestamps unless actual file metadata supports it.
"""
from datetime import datetime
from typing import List, Optional


class TimelineBuilder:
    """Accumulates timeline events during a single pipeline run."""

    def __init__(self):
        self._events: List[dict] = []

    def add(self, event_type: str, description: str, metadata: Optional[dict] = None):
        self._events.append({
            "event": event_type,
            "description": description,
            "timestamp": datetime.utcnow().isoformat() + "Z",
            "metadata": metadata or {},
        })

    def build(self, has_sufficient_evidence: bool) -> dict:
        label = "Probable forensic sequence" if has_sufficient_evidence else "Processing timeline"
        return {
            "status": "completed",
            "label": label,
            "events": self._events,
            "disclaimer": "This timeline reflects the order in which the automated pipeline "
                           "produced findings during this screening session. It is not an exact "
                           "historical record of when the document itself was edited unless "
                           "supported by verified file metadata.",
        }
