"""
routes/dashboard.py
Dynamically computed dashboard summary (never hardcoded).
"""
from flask import Blueprint
from flask_jwt_extended import jwt_required

from db import db
from utils.response import success

dashboard_bp = Blueprint("dashboard", __name__, url_prefix="/api/dashboard")


@dashboard_bp.route("/summary", methods=["GET"])
@jwt_required()
def summary():
    total_cases = db.cases.count_documents({})
    pending_cases = db.cases.count_documents({"status": "PENDING"})
    completed_cases = db.cases.count_documents({"status": "COMPLETED"})
    escalated_cases = db.cases.count_documents({"status": "ESCALATED"})
    high_risk_cases = db.cases.count_documents({"risk_level": {"$in": ["HIGH", "CRITICAL"]}})

    pipeline = [
        {"$match": {"processing_time_ms": {"$ne": None}}},
        {"$group": {"_id": None, "avg_ms": {"$avg": "$processing_time_ms"}}},
    ]
    avg_result = list(db.verification_results.aggregate(pipeline))
    avg_processing_ms = round(avg_result[0]["avg_ms"], 2) if avg_result else None

    verified = db.cases.count_documents({"final_decision": "VERIFIED"})
    decided = db.cases.count_documents({"final_decision": {"$ne": "PENDING"}})
    success_rate = round((verified / decided) * 100, 2) if decided else None

    return success({
        "total_cases": total_cases,
        "pending_cases": pending_cases,
        "completed_cases": completed_cases,
        "escalated_cases": escalated_cases,
        "high_risk_cases": high_risk_cases,
        "average_processing_time_ms": avg_processing_ms,
        "verification_success_rate_percent": success_rate,
    })
