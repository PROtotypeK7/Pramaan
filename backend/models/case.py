"""
models/case.py
Case persistence: creation, status transitions, and queries.
"""
import uuid
from datetime import datetime
from typing import Optional

from db import db
from utils.case_number import generate_case_number

VALID_STATUS = ("PENDING", "PROCESSING", "COMPLETED", "ESCALATED", "CLOSED")
VALID_DECISION = ("PENDING", "VERIFIED", "ESCALATED", "REJECTED", "MANUAL_REVIEW")
VALID_PRIORITY = ("LOW", "NORMAL", "HIGH", "URGENT")


def _next_sequence() -> int:
    counter = db.counters.find_one_and_update(
        {"_id": "case_number"},
        {"$inc": {"seq": 1}},
        upsert=True,
        return_document=True,
    )
    return counter["seq"]


def create_case(officer_id: str, priority: str = "NORMAL") -> dict:
    case = {
        "_id": str(uuid.uuid4()),
        "case_number": generate_case_number(_next_sequence()),
        "officer_id": officer_id,
        "status": "PENDING",
        "priority": priority if priority in VALID_PRIORITY else "NORMAL",
        "document_ids": [],
        "verification_result_id": None,
        "risk_level": None,
        "risk_score": None,
        "final_decision": "PENDING",
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow(),
    }
    db.cases.insert_one(case)
    return case


def get_case(case_id: str) -> Optional[dict]:
    return db.cases.find_one({"_id": case_id})


def list_cases(officer_id: Optional[str] = None, status: Optional[str] = None,
               limit: int = 50, skip: int = 0) -> list:
    query = {}
    if officer_id:
        query["officer_id"] = officer_id
    if status:
        query["status"] = status
    cursor = db.cases.find(query).sort("created_at", -1).skip(skip).limit(limit)
    return list(cursor)


def add_document(case_id: str, document_id: str):
    db.cases.update_one(
        {"_id": case_id},
        {"$addToSet": {"document_ids": document_id}, "$set": {"updated_at": datetime.utcnow()}},
    )


def update_status(case_id: str, status: str):
    if status not in VALID_STATUS:
        raise ValueError(f"Invalid status: {status}")
    db.cases.update_one({"_id": case_id}, {"$set": {"status": status, "updated_at": datetime.utcnow()}})


def update_risk(case_id: str, risk_score: float, risk_level: str, verification_result_id: str):
    db.cases.update_one(
        {"_id": case_id},
        {
            "$set": {
                "risk_score": risk_score,
                "risk_level": risk_level,
                "verification_result_id": verification_result_id,
                "status": "COMPLETED",
                "updated_at": datetime.utcnow(),
            }
        },
    )


def set_decision(case_id: str, decision: str):
    if decision not in VALID_DECISION:
        raise ValueError(f"Invalid decision: {decision}")
    status_map = {
        "VERIFIED": "CLOSED",
        "REJECTED": "CLOSED",
        "ESCALATED": "ESCALATED",
        "MANUAL_REVIEW": "PROCESSING",
    }
    update = {"final_decision": decision, "updated_at": datetime.utcnow()}
    if decision in status_map:
        update["status"] = status_map[decision]
    db.cases.update_one({"_id": case_id}, {"$set": update})
