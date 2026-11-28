"""
services/document_validation.py
Rule-based cross-field validation: OCR vs MRZ consistency, date sanity,
document number formats, and other logical inconsistencies. Every finding
is returned as structured evidence, never as a bare boolean verdict.
"""
from datetime import datetime
from typing import Optional

from utils.validation import parse_date_flexible, is_plausible_dob


def _finding(finding_type: str, field: Optional[str], severity: str, description: str) -> dict:
    return {"type": finding_type, "field": field, "severity": severity, "description": description}


def validate_document(ocr_fields: dict, mrz_result: Optional[dict]) -> dict:
    findings = []

    # Required-field presence (soft check - not every doc has every field)
    if not ocr_fields.get("name") and not (mrz_result or {}).get("fields", {}).get("surname"):
        findings.append(_finding("MISSING_FIELD", "name", "MEDIUM",
                                  "No name could be extracted from OCR or MRZ"))

    # DOB plausibility
    dob_raw = ocr_fields.get("date_of_birth")
    dob_parsed = parse_date_flexible(dob_raw) if dob_raw else None
    if dob_raw and not is_plausible_dob(dob_parsed):
        findings.append(_finding("IMPLAUSIBLE_DATE", "date_of_birth", "HIGH",
                                  f"Date of birth '{dob_raw}' is not plausible"))

    # Expiry sanity
    expiry_raw = ocr_fields.get("expiry_date")
    expiry_parsed = parse_date_flexible(expiry_raw) if expiry_raw else None
    if expiry_parsed and expiry_parsed < datetime.utcnow():
        findings.append(_finding("EXPIRED_DOCUMENT", "expiry_date", "MEDIUM",
                                  "The document's expiry date has passed"))

    # OCR vs MRZ cross-consistency
    if mrz_result and mrz_result.get("mrz_found") and mrz_result.get("fields"):
        mrz_fields = mrz_result["fields"]

        if not mrz_result.get("valid", True):
            findings.append(_finding("MRZ_CHECKSUM_FAILURE", None, "HIGH",
                                      "One or more MRZ check digits failed validation"))

        ocr_doc_no = (ocr_fields.get("document_number") or "").replace(" ", "").upper()
        mrz_doc_no = (mrz_fields.get("document_number") or "").upper()
        if ocr_doc_no and mrz_doc_no and ocr_doc_no != mrz_doc_no:
            findings.append(_finding("FIELD_INCONSISTENCY", "document_number", "HIGH",
                                      "OCR document number differs from MRZ document number"))

        ocr_dob = ocr_fields.get("date_of_birth")
        mrz_dob = mrz_fields.get("date_of_birth")
        if ocr_dob and mrz_dob and _normalize_date(ocr_dob) != mrz_dob:
            findings.append(_finding("FIELD_INCONSISTENCY", "date_of_birth", "HIGH",
                                      "OCR DOB differs from MRZ DOB"))

        ocr_nat = (ocr_fields.get("nationality") or "").upper()
        mrz_nat = (mrz_fields.get("nationality") or "").upper()
        if ocr_nat and mrz_nat and ocr_nat[:3] != mrz_nat[:3]:
            findings.append(_finding("FIELD_INCONSISTENCY", "nationality", "MEDIUM",
                                      "OCR nationality differs from MRZ nationality"))

    severity_rank = {"LOW": 0, "MEDIUM": 1, "HIGH": 2}
    highest = max((severity_rank.get(f["severity"], 0) for f in findings), default=-1)
    overall = ["CLEAN", "LOW", "MEDIUM", "HIGH"][highest + 1]

    return {"status": "completed", "findings": findings, "overall": overall}


def _normalize_date(value: str) -> Optional[str]:
    dt = parse_date_flexible(value)
    if not dt:
        return None
    return dt.strftime("%y-%m-%d")
