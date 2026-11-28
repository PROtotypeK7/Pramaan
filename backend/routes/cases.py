"""
routes/cases.py
Case lifecycle endpoints: create/list/view/update + officer decisions.
"""
from flask import Blueprint, request
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt

from models import case as case_model
from models import verification as verification_model
from models import audit as audit_model
from services.audit_service import log_action
from utils.response import success, error

cases_bp = Blueprint("cases", __name__, url_prefix="/api/cases")


def _serialize_case(case: dict) -> dict:
    return {
        "case_id": case["_id"],
        "case_number": case["case_number"],
        "officer_id": case["officer_id"],
        "status": case["status"],
        "priority": case["priority"],
        "document_ids": case["document_ids"],
        "risk_level": case.get("risk_level"),
        "risk_score": case.get("risk_score"),
        "final_decision": case["final_decision"],
        "created_at": case["created_at"],
        "updated_at": case["updated_at"],
    }


@cases_bp.route("", methods=["GET"])
@jwt_required()
def list_cases():
    status = request.args.get("status")
    mine_only = request.args.get("mine") == "true"
    user_id = get_jwt_identity()
    claims = get_jwt()
    officer_id = user_id if mine_only else None
    cases = case_model.list_cases(officer_id=officer_id, status=status)
    return success([_serialize_case(c) for c in cases])


@cases_bp.route("", methods=["POST"])
@jwt_required()
def create_case():
    user_id = get_jwt_identity()
    payload = request.get_json(silent=True) or {}
    priority = payload.get("priority", "NORMAL")
    case = case_model.create_case(officer_id=user_id, priority=priority)
    log_action(user_id, "CASE_CREATED", case["_id"])
    return success(_serialize_case(case), "Case created", 201)


@cases_bp.route("/<case_id>", methods=["GET"])
@jwt_required()
def get_case(case_id):
    user_id = get_jwt_identity()
    case = case_model.get_case(case_id)
    if not case:
        return error("NOT_FOUND", "Case not found", 404)
    log_action(user_id, "CASE_VIEWED", case_id)
    verification_result = verification_model.get_verification_result(case_id)
    return success({"case": _serialize_case(case), "verification_result": verification_result})


@cases_bp.route("/<case_id>", methods=["PATCH"])
@jwt_required()
def update_case(case_id):
    user_id = get_jwt_identity()
    case = case_model.get_case(case_id)
    if not case:
        return error("NOT_FOUND", "Case not found", 404)
    payload = request.get_json(silent=True) or {}
    if "status" in payload:
        try:
            case_model.update_status(case_id, payload["status"])
        except ValueError as exc:
            return error("VALIDATION_ERROR", str(exc), 422)
    log_action(user_id, "CASE_UPDATED", case_id, payload)
    return success(_serialize_case(case_model.get_case(case_id)))


def _decide(case_id, decision, action_name):
    user_id = get_jwt_identity()
    case = case_model.get_case(case_id)
    if not case:
        return error("NOT_FOUND", "Case not found", 404)
    try:
        case_model.set_decision(case_id, decision)
    except ValueError as exc:
        return error("VALIDATION_ERROR", str(exc), 422)
    log_action(user_id, action_name, case_id, {"decision": decision})
    return success(_serialize_case(case_model.get_case(case_id)), f"Case marked as {decision}")


@cases_bp.route("/<case_id>/approve", methods=["POST"])
@jwt_required()
def approve_case(case_id):
    return _decide(case_id, "VERIFIED", "CASE_APPROVED")


@cases_bp.route("/<case_id>/escalate", methods=["POST"])
@jwt_required()
def escalate_case(case_id):
    return _decide(case_id, "ESCALATED", "CASE_ESCALATED")


@cases_bp.route("/<case_id>/reject", methods=["POST"])
@jwt_required()
def reject_case(case_id):
    return _decide(case_id, "REJECTED", "CASE_REJECTED")
