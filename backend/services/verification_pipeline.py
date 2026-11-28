"""
services/verification_pipeline.py
Orchestrates the full PRAMAAN screening pipeline for a case, calling each
service in order, persisting per-module results, and never fabricating a
result for a module that failed or is unavailable.
"""
import time
import logging
from typing import Optional

from models import verification as verification_model
from models import document as document_model
from models import case as case_model
from models import identity as identity_model
from services import ocr_service, mrz_service, document_validation
from services import pixel_forensics, face_verification, identity_graph
from services import risk_engine, evidence_engine
from services.timeline_service import TimelineBuilder
from services.audit_service import log_action

logger = logging.getLogger("pramaan.pipeline")


def run_pipeline(case_id: str, primary_document_id: str, reference_face_path: Optional[str] = None,
                  actor_user_id: Optional[str] = None) -> dict:
    start = time.time()
    timeline = TimelineBuilder()
    timeline.add("DOCUMENT_UPLOADED", "Document received and hashed for processing")

    case = case_model.get_case(case_id)
    document = document_model.get_document(primary_document_id)
    if not case or not document:
        return {"status": "error", "message": "Case or document not found"}

    case_model.update_status(case_id, "PROCESSING")
    # Ensure a fresh verification result exists before module updates.
    if verification_model.get_verification_result(case_id) is None:
        verification_model.create_verification_result(case_id)
    file_path = document["file_path"]

    # --- OCR ---
    ocr_result = ocr_service.run_ocr(file_path)
    verification_model.update_module(case_id, "ocr", ocr_result)
    if ocr_result.get("status") == "completed":
        document_model.update_extracted_fields(primary_document_id, ocr_result.get("fields", {}))
        timeline.add("OCR_COMPLETED", "Text and fields extracted from document")
    else:
        timeline.add("OCR_COMPLETED", f"OCR did not complete: {ocr_result.get('status')}")

    # --- MRZ ---
    mrz_result = {"status": "unavailable", "message": "MRZ analysis skipped - OCR unavailable"}
    if ocr_result.get("status") == "completed":
        mrz_result = mrz_service.analyze_mrz(raw_text=ocr_result.get("raw_text", ""))
        if mrz_result.get("mrz_found"):
            document_model.update_mrz_data(primary_document_id, mrz_result.get("fields", {}))
    verification_model.update_module(case_id, "mrz", mrz_result)
    timeline.add("MRZ_ANALYSED", f"MRZ status: {mrz_result.get('status')}")

    # --- Document validation ---
    validation_result = document_validation.validate_document(
        ocr_result.get("fields", {}) if ocr_result.get("status") == "completed" else {},
        mrz_result,
    )
    verification_model.update_module(case_id, "validation", validation_result)
    timeline.add("VALIDATION_COMPLETED", f"{len(validation_result.get('findings', []))} finding(s) generated")

    # --- Pixel forensics ---
    forensics_result = pixel_forensics.analyze_forensics(file_path, case_id)
    verification_model.update_module(case_id, "forensics", forensics_result)
    if forensics_result.get("status") == "completed" and forensics_result.get("suspicious_regions"):
        timeline.add("FORENSIC_ANOMALY_DETECTED",
                      f"{len(forensics_result['suspicious_regions'])} suspicious region(s) flagged")
    else:
        timeline.add("FORENSIC_ANALYSIS_COMPLETED", f"Forensics status: {forensics_result.get('status')}")

    # --- Face verification (only if a reference image was supplied) ---
    if reference_face_path:
        face_result = face_verification.compare_faces(file_path, reference_face_path)
    else:
        face_result = {"status": "unavailable", "message": "No reference face image supplied for comparison"}
    verification_model.update_module(case_id, "face_verification", face_result)
    timeline.add("FACE_VERIFIED", f"Face verification status: {face_result.get('status')}")

    # --- Identity graph ---
    identity_findings = []
    identity_graph_result = {"status": "unavailable", "message": "Identity graph disabled"}
    fields = ocr_result.get("fields", {}) if ocr_result.get("status") == "completed" else {}
    embedding = None
    if reference_face_path:
        embedding_result = face_verification.extract_embedding(file_path)
        if embedding_result.get("status") == "completed":
            embedding = embedding_result.get("embedding")

    try:
        new_identity = identity_graph.register_identity(
            name=fields.get("name", "UNKNOWN"),
            dob=fields.get("date_of_birth"),
            nationality=fields.get("nationality"),
            document_number=fields.get("document_number"),
            face_embedding=embedding,
            case_id=case_id,
        )
        identity_findings = identity_graph.find_potential_collisions(new_identity)
        identity_graph_result = {"status": "completed", "identity_id": new_identity["_id"],
                                  "findings": identity_findings}
        if identity_findings:
            timeline.add("IDENTITY_COLLISION_DETECTED",
                          f"{len(identity_findings)} potential cross-identity association(s) found")
    except Exception as exc:
        logger.exception("Identity graph processing failed")
        identity_graph_result = {"status": "error", "message": str(exc)}
    verification_model.update_module(case_id, "identity_graph", identity_graph_result)

    # --- Risk engine ---
    risk_result = risk_engine.compute_risk(
        validation_result, forensics_result, face_result, identity_findings, ocr_result
    )
    verification_model.update_module(case_id, "risk", risk_result)
    timeline.add("RISK_ASSESSED", f"Risk level: {risk_result['risk_level']} (score {risk_result['risk_score']})")

    # --- Evidence engine ---
    evidence_result = evidence_engine.build_evidence(
        validation_result, forensics_result, face_result, identity_findings, risk_result
    )
    verification_model.update_module(case_id, "evidence", evidence_result)

    has_sufficient_evidence = len(evidence_result.get("items", [])) >= 2
    timeline_result = timeline.build(has_sufficient_evidence)
    verification_model.update_module(case_id, "timeline", timeline_result)

    # --- Overall status ---
    module_statuses = [ocr_result.get("status"), mrz_result.get("status"), validation_result.get("status"),
                        forensics_result.get("status"), face_result.get("status"),
                        identity_graph_result.get("status")]
    critical_failed = any(s == "error" for s in [ocr_result.get("status"), forensics_result.get("status")])
    overall_status = "PARTIAL" if critical_failed else "COMPLETED"

    processing_time_ms = round((time.time() - start) * 1000, 2)
    verification_model.finalize(case_id, processing_time_ms, overall_status)

    case_model.update_risk(case_id, risk_result["risk_score"], risk_result["risk_level"],
                            verification_model.get_verification_result(case_id)["_id"])

    log_action(actor_user_id, "VERIFICATION_COMPLETED", case_id,
               {"risk_level": risk_result["risk_level"], "overall_status": overall_status})

    return verification_model.get_verification_result(case_id)
