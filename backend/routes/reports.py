"""
routes/reports.py
PDF report generation and retrieval.
"""
import os
from flask import Blueprint, send_file
from flask_jwt_extended import jwt_required, get_jwt_identity

from models import case as case_model
from models import verification as verification_model
from models import user as user_model
from services.report_service import generate_report
from services.audit_service import log_action
from utils.response import success, error

reports_bp = Blueprint("reports", __name__, url_prefix="/api/reports")


@reports_bp.route("/<case_id>/generate", methods=["POST"])
@jwt_required()
def generate(case_id):
    user_id = get_jwt_identity()
    case = case_model.get_case(case_id)
    if not case:
        return error("NOT_FOUND", "Case not found", 404)
    verification_result = verification_model.get_verification_result(case_id) or {}
    officer = user_model.find_by_id(case["officer_id"]) or {"name": "Unknown", "officer_id": "Unknown"}

    try:
        report_path = generate_report(case, verification_result, officer)
    except Exception as exc:
        return error("REPORT_GENERATION_FAILED", f"Could not generate report: {exc}", 500)

    log_action(user_id, "REPORT_GENERATED", case_id, {"path": os.path.basename(report_path)})
    return success({"report_filename": os.path.basename(report_path)}, "Report generated")


@reports_bp.route("/<case_id>/download", methods=["GET"])
@jwt_required()
def download(case_id):
    case = case_model.get_case(case_id)
    if not case:
        return error("NOT_FOUND", "Case not found", 404)
    from config import config
    report_path = os.path.join(config.REPORT_FOLDER, f"{case['case_number']}_report.pdf")
    if not os.path.exists(report_path):
        return error("NOT_FOUND", "Report has not been generated yet", 404)
    return send_file(report_path, as_attachment=True, download_name=os.path.basename(report_path))
