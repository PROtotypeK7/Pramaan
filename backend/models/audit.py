"""
models/audit.py
Append-only audit log persistence. No update/delete helpers are exposed
deliberately, so audit entries cannot be casually modified through the app.
"""
import uuid
from datetime import datetime
from typing import Optional

from db import db


def write_audit(user_id: Optional[str], action: str, case_id: Optional[str] = None,
                 ip_address: Optional[str] = None, metadata: Optional[dict] = None) -> dict:
    entry = {
        "_id": str(uuid.uuid4()),
        "user_id": user_id,
        "action": action,
        "case_id": case_id,
        "timestamp": datetime.utcnow(),
        "ip_address": ip_address,
        "metadata": metadata or {},
    }
    db.audit_logs.insert_one(entry)
    return entry


def list_audit_for_case(case_id: str) -> list:
    return list(db.audit_logs.find({"case_id": case_id}).sort("timestamp", 1))


def list_recent_audit(limit: int = 100) -> list:
    return list(db.audit_logs.find({}).sort("timestamp", -1).limit(limit))
