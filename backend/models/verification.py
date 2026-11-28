"""
models/verification.py
Persistence for the full verification_result document produced by the
pipeline: one module status/result block per pipeline stage.
"""
import uuid
from datetime import datetime
from typing import Optional

from db import db

MODULE_STATUS = ("AVAILABLE", "UNAVAILABLE", "ERROR", "PARTIAL", "COMPLETED")


def create_verification_result(case_id: str) -> dict:
    result = {
        "_id": str(uuid.uuid4()),
        "case_id": case_id,
        "ocr": {"status": "PENDING"},
        "mrz": {"status": "PENDING"},
        "validation": {"status": "PENDING"},
        "forensics": {"status": "PENDING"},
        "face_verification": {"status": "PENDING"},
        "identity_graph": {"status": "PENDING"},
        "risk": {"status": "PENDING"},
        "evidence": {"status": "PENDING"},
        "timeline": {"status": "PENDING"},
        "processing_time_ms": None,
        "overall_status": "PENDING",
        "created_at": datetime.utcnow(),
    }
    db.verification_results.insert_one(result)
    return result


def get_verification_result(case_id: str) -> Optional[dict]:
    return db.verification_results.find_one({"case_id": case_id})


def update_module(case_id: str, module: str, payload: dict):
    db.verification_results.update_one({"case_id": case_id}, {"$set": {module: payload}})


def finalize(case_id: str, processing_time_ms: float, overall_status: str):
    db.verification_results.update_one(
        {"case_id": case_id},
        {"$set": {"processing_time_ms": processing_time_ms, "overall_status": overall_status}},
    )
