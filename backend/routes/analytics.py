"""
routes/analytics.py
Aggregated analytics endpoints using MongoDB aggregation pipelines.
"""
from flask import Blueprint
from flask_jwt_extended import jwt_required

from db import db
from utils.response import success

analytics_bp = Blueprint("analytics", __name__, url_prefix="/api/analytics")


@analytics_bp.route("/overview", methods=["GET"])
@jwt_required()
def overview():
    total_documents = db.documents.count_documents({})
    total_identities = db.identities.count_documents({})
    total_relationships = db.identity_relationships.count_documents({})
    total_audit_events = db.audit_logs.count_documents({})
    return success({
        "total_documents": total_documents,
        "total_identities": total_identities,
        "total_identity_relationships": total_relationships,
        "total_audit_events": total_audit_events,
    })


@analytics_bp.route("/risk-distribution", methods=["GET"])
@jwt_required()
def risk_distribution():
    pipeline = [
        {"$match": {"risk_level": {"$ne": None}}},
        {"$group": {"_id": "$risk_level", "count": {"$sum": 1}}},
    ]
    results = list(db.cases.aggregate(pipeline))
    return success({r["_id"]: r["count"] for r in results})


@analytics_bp.route("/document-types", methods=["GET"])
@jwt_required()
def document_types():
    pipeline = [
        {"$group": {"_id": "$document_type", "count": {"$sum": 1}}},
    ]
    results = list(db.documents.aggregate(pipeline))
    return success({r["_id"]: r["count"] for r in results})


@analytics_bp.route("/forensic-findings", methods=["GET"])
@jwt_required()
def forensic_findings():
    pipeline = [
        {"$match": {"forensics.status": "completed"}},
        {"$project": {"severity": "$forensics.overall_severity"}},
        {"$group": {"_id": "$severity", "count": {"$sum": 1}}},
    ]
    results = list(db.verification_results.aggregate(pipeline))
    return success({r["_id"]: r["count"] for r in results})
