"""
utils/validation.py
Generic input validation helpers used by routes and services.
"""
import re
from datetime import datetime
from typing import Optional

_EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")

DATE_FORMATS = ("%Y-%m-%d", "%d/%m/%Y", "%d-%m-%Y", "%y%m%d")


def is_valid_email(value: str) -> bool:
    return bool(value) and bool(_EMAIL_RE.match(value))


def parse_date_flexible(value: str) -> Optional[datetime]:
    """Try a handful of common document date formats before giving up."""
    if not value:
        return None
    value = value.strip()
    for fmt in DATE_FORMATS:
        try:
            return datetime.strptime(value, fmt)
        except ValueError:
            continue
    return None


def is_plausible_dob(dob: Optional[datetime]) -> bool:
    if dob is None:
        return False
    now = datetime.utcnow()
    age_days = (now - dob).days
    return 0 <= age_days <= 130 * 365


def require_fields(payload: dict, fields: list) -> list:
    """Return the list of missing/empty required fields from a JSON payload."""
    missing = []
    for field in fields:
        if field not in payload or payload[field] in (None, ""):
            missing.append(field)
    return missing
