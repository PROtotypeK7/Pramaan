"""
routes/verification.py
Document upload + verification pipeline endpoints (full pipeline and
individual module endpoints for debugging/manual re-runs).
"""
import os
import tempfile

from flask import Blueprint, request, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity

from config import config
from models import case as case_model
from models import document as document_model
from services import ocr_service, mrz_service, document_validation
from services import pixel_forensics, face_verification
from services import risk_engine
from services.verification_pipeline import run_pipeline
from services.audit_service import log_action
from utils.file_utils import (
    allowed_extension, detect_file_type_by_magic_bytes, generate_secure_filename, ensure_upload_dirs
)
from utils.hashing import sha256_of_file
from utils.response import success, error

verification_bp = Blueprint("verification", __name__, url_prefix="/api/verification")


@verification_bp.route("/upload", methods=["POST"])
@jwt_required()
def upload_document():
    ensure_upload_dirs()
    user_id = get_jwt_identity()

    if "document" not in request.files:
        return error("VALIDATION_ERROR", "No 'document' file part in the request", 422)

    file = request.files["document"]
    document_type = request.form.get("document_type", "UNKNOWN")
    case_id = request.form.get("case_id")

    if file.filename == "":
        return error("VALIDATION_ERROR", "No file selected", 422)
    if not allowed_extension(file.filename):
        return error("UNSUPPORTED_FILE_TYPE", "Only PDF, JPG, JPEG, PNG files are allowed", 422)

    if case_id:
        case = case_model.get_case(case_id)
        if not case:
            return error("NOT_FOUND", "Case not found", 404)
    else:
        case = case_model.create_case(officer_id=user_id)
        case_id = case["_id"]

    stored_filename, ext = generate_secure_filename(file.filename)
    dest_path = os.path.join(config.UPLOAD_FOLDER, stored_filename)
    file.save(dest_path)

    if os.path.getsize(dest_path) > config.MAX_CONTENT_LENGTH:
        os.remove(dest_path)
        return error("PAYLOAD_TOO_LARGE", "File exceeds the maximum allowed size", 413)

    detected_type = detect_file_type_by_magic_bytes(dest_path)
    if detected_type is None or (detected_type == "jpg" and ext not in ("jpg", "jpeg")) or \
            (detected_type != "jpg" and detected_type != ext):
        os.remove(dest_path)
        return error("FILE_SIGNATURE_MISMATCH",
                     "The file's actual content does not match its extension", 422)

    checksum = sha256_of_file(dest_path)
    document = document_model.create_document(
        case_id=case_id, document_type=document_type, original_filename=file.filename,
        stored_filename=stored_filename, file_path=dest_path,
        mime_type=file.mimetype, file_size=os.path.getsize(dest_path), sha256=checksum,
    )
    case_model.add_document(case_id, document["_id"])
    log_action(user_id, "DOCUMENT_UPLOADED", case_id, {"document_id": document["_id"], "sha256": checksum})

    return success({
        "case_id": case_id,
        "document_id": document["_id"],
        "sha256": checksum,
        "stored_filename": stored_filename,
    }, "Document uploaded successfully", 201)


@verification_bp.route("/run/<case_id>", methods=["POST"])
@jwt_required()
def run_full_pipeline(case_id):
    user_id = get_jwt_identity()
    case = case_model.get_case(case_id)
    if not case:
        return error("NOT_FOUND", "Case not found", 404)
    if not case.get("document_ids"):
        return error("NO_DOCUMENTS", "This case has no uploaded documents", 422)

    primary_document_id = case["document_ids"][0]
    reference_face_path = None

    if "reference_face" in request.files:
        ref_file = request.files["reference_face"]
        if ref_file.filename and allowed_extension(ref_file.filename):
            tmp_dir = tempfile.mkdtemp()
            reference_face_path = os.path.join(tmp_dir, generate_secure_filename(ref_file.filename)[0])
            ref_file.save(reference_face_path)

    log_action(user_id, "VERIFICATION_STARTED", case_id)
    result = run_pipeline(case_id, primary_document_id, reference_face_path, actor_user_id=user_id)

    if reference_face_path and os.path.exists(reference_face_path):
        os.remove(reference_face_path)

    if result.get("status") == "error":
        return error("PIPELINE_ERROR", result.get("message", "Pipeline execution failed"), 500)
    return success(result, "Verification pipeline completed")




@verification_bp.route("/model-status", methods=["GET"])
@jwt_required()
def model_status():
    """Show which AI engines are actually available on this machine."""
    from services import ml_model_service, seed_adapter
    return success({
        "ocr": {"engine": config.OCR_ENGINE, "available": bool(__import__("services.ocr_service", fromlist=["is_available"]).is_available())},
        "face": {"engine": config.FACE_ENGINE, "available": bool(face_verification.is_available())},
        "forensic_ml": {"engine": "PRAMAAN-ForensicRF-Synthetic-v1", "available": bool(ml_model_service.is_available())},
        "seed": seed_adapter.analyze("") if config.ENABLE_SEED_MODEL else {"status":"disabled"},
        "note": "Availability is not accuracy; all outputs require human review."
    })


def _resolve_document_path(case_id_or_doc_id: str) -> str:
    document = document_model.get_document(case_id_or_doc_id)
    if document:
        return document["file_path"]
    case = case_model.get_case(case_id_or_doc_id)
    if case and case.get("document_ids"):
        doc = document_model.get_document(case["document_ids"][0])
        if doc:
            return doc["file_path"]
    return None


@verification_bp.route("/ocr", methods=["POST"])
@jwt_required()
def ocr_endpoint():
    document_id = request.get_json(silent=True, force=True).get("document_id") if request.is_json else request.form.get("document_id")
    if not document_id:
        return error("VALIDATION_ERROR", "document_id is required", 422)
    file_path = _resolve_document_path(document_id)
    if not file_path:
        return error("NOT_FOUND", "Document not found", 404)
    return success(ocr_service.run_ocr(file_path))


@verification_bp.route("/mrz", methods=["POST"])
@jwt_required()
def mrz_endpoint():
    payload = request.get_json(silent=True) or {}
    document_id = payload.get("document_id")
    if not document_id:
        return error("VALIDATION_ERROR", "document_id is required", 422)
    file_path = _resolve_document_path(document_id)
    if not file_path:
        return error("NOT_FOUND", "Document not found", 404)
    ocr_result = ocr_service.run_ocr(file_path)
    if ocr_result.get("status") != "completed":
        return success({"status": ocr_result.get("status"), "message": "OCR unavailable, cannot run MRZ"})
    return success(mrz_service.analyze_mrz(raw_text=ocr_result.get("raw_text", "")))


@verification_bp.route("/forensics", methods=["POST"])
@jwt_required()
def forensics_endpoint():
    payload = request.get_json(silent=True) or {}
    document_id = payload.get("document_id")
    case_id = payload.get("case_id", document_id)
    if not document_id:
        return error("VALIDATION_ERROR", "document_id is required", 422)
    file_path = _resolve_document_path(document_id)
    if not file_path:
        return error("NOT_FOUND", "Document not found", 404)
    return success(pixel_forensics.analyze_forensics(file_path, case_id))


@verification_bp.route("/face", methods=["POST"])
@jwt_required()
def face_endpoint():
    if "document" not in request.files or "reference" not in request.files:
        return error("VALIDATION_ERROR", "Both 'document' and 'reference' image files are required", 422)

    tmp_dir = tempfile.mkdtemp()
    doc_file = request.files["document"]
    ref_file = request.files["reference"]

    if not (allowed_extension(doc_file.filename) and allowed_extension(ref_file.filename)):
        return error("UNSUPPORTED_FILE_TYPE", "Only PDF, JPG, JPEG, PNG files are allowed", 422)

    doc_path = os.path.join(tmp_dir, generate_secure_filename(doc_file.filename)[0])
    ref_path = os.path.join(tmp_dir, generate_secure_filename(ref_file.filename)[0])
    doc_file.save(doc_path)
    ref_file.save(ref_path)

    result = face_verification.compare_faces(doc_path, ref_path)

    for p in (doc_path, ref_path):
        if os.path.exists(p):
            os.remove(p)

    if result.get("status") == "unavailable":
        return success(result, "Face verification engine unavailable", 200)
    return success(result)


@verification_bp.route("/validate", methods=["POST"])
@jwt_required()
def validate_endpoint():
    payload = request.get_json(silent=True) or {}
    document_id = payload.get("document_id")
    if not document_id:
        return error("VALIDATION_ERROR", "document_id is required", 422)
    file_path = _resolve_document_path(document_id)
    if not file_path:
        return error("NOT_FOUND", "Document not found", 404)

    ocr_result = ocr_service.run_ocr(file_path)
    mrz_result = mrz_service.analyze_mrz(raw_text=ocr_result.get("raw_text", "")) if ocr_result.get("status") == "completed" else None
    fields = ocr_result.get("fields", {}) if ocr_result.get("status") == "completed" else {}
    return success(document_validation.validate_document(fields, mrz_result))


@verification_bp.route("/risk", methods=["POST"])
@jwt_required()
def risk_endpoint():
    payload = request.get_json(silent=True) or {}
    case_id = payload.get("case_id")
    if not case_id:
        return error("VALIDATION_ERROR", "case_id is required", 422)
    from models import verification as verification_model
    result = verification_model.get_verification_result(case_id)
    if not result:
        return error("NOT_FOUND", "No verification result found for this case yet", 404)
    computed = risk_engine.compute_risk(
        result.get("validation", {}), result.get("forensics", {}),
        result.get("face_verification", {}),
        (result.get("identity_graph", {}) or {}).get("findings", []),
        result.get("ocr", {}),
    )
    return success(computed)
