"""
services/mrz_service.py
MRZ (Machine Readable Zone) detection, parsing and ICAO check-digit
validation for TD3 (passport, 2-line, 44-char) style MRZ blocks.
"""
import re
from typing import Optional, List

from services.ocr_service import run_ocr

_MRZ_CHARSET = re.compile(r"^[A-Z0-9<]{30,44}$")

_WEIGHTS = [7, 3, 1]


def _char_value(ch: str) -> int:
    if ch == "<":
        return 0
    if ch.isdigit():
        return int(ch)
    return ord(ch) - ord("A") + 10


def _check_digit(data: str) -> int:
    total = 0
    for i, ch in enumerate(data):
        total += _char_value(ch) * _WEIGHTS[i % 3]
    return total % 10


def detect_mrz_lines(raw_text: str) -> List[str]:
    """Scan OCR raw text for candidate MRZ lines (long strings of A-Z0-9<)."""
    candidates = []
    for line in raw_text.splitlines():
        normalized = _normalize_line(line)
        if len(normalized) >= 30 and _MRZ_CHARSET.match(normalized):
            candidates.append(normalized)
    return candidates[-2:] if len(candidates) >= 2 else candidates


def _normalize_line(line: str) -> str:
    """Normalize common OCR confusions for MRZ text (spaces removed,
    letters that resemble '<' fixed up where safe)."""
    line = line.upper().replace(" ", "")
    line = re.sub(r"[^A-Z0-9<]", "<", line)
    return line


def parse_td3(line1: str, line2: str) -> dict:
    """Parse a 2-line TD3 (passport) MRZ block. Pads lines defensively if
    OCR dropped trailing filler characters."""
    line1 = line1.ljust(44, "<")[:44]
    line2 = line2.ljust(44, "<")[:44]

    doc_type = line1[0:2].replace("<", "")
    issuing_country = line1[2:5]
    names_field = line1[5:44]
    surname, _, given = names_field.partition("<<")
    surname = surname.replace("<", " ").strip()
    given_names = given.replace("<", " ").strip()

    document_number = line2[0:9].replace("<", "")
    document_number_check = line2[9]
    nationality = line2[10:13]
    dob = line2[13:19]
    dob_check = line2[19]
    sex = line2[20]
    expiry = line2[21:27]
    expiry_check = line2[27]
    personal_number = line2[28:42].replace("<", "")
    personal_number_check = line2[42]
    composite_check = line2[43]

    checks = {
        "document_number": str(_check_digit(line2[0:9])) == document_number_check,
        "date_of_birth": str(_check_digit(dob)) == dob_check,
        "expiry_date": str(_check_digit(expiry)) == expiry_check,
    }

    composite_input = (
        line2[0:10] + line2[13:20] + line2[21:43]
    )
    checks["composite"] = str(_check_digit(composite_input) % 10) == composite_check

    return {
        "document_type": doc_type,
        "issuing_country": issuing_country,
        "surname": surname,
        "given_names": given_names,
        "document_number": document_number,
        "nationality": nationality,
        "date_of_birth": _format_yymmdd(dob),
        "sex": sex if sex in ("M", "F") else "X",
        "expiry_date": _format_yymmdd(expiry),
        "personal_number": personal_number or None,
        "checks": checks,
        "valid": all(checks.values()),
    }


def _format_yymmdd(value: str) -> Optional[str]:
    if len(value) != 6 or not value.isdigit():
        return None
    yy, mm, dd = value[0:2], value[2:4], value[4:6]
    return f"{yy}-{mm}-{dd}"


def analyze_mrz(file_path: Optional[str] = None, raw_text: Optional[str] = None) -> dict:
    """Detect and validate MRZ from either a document file (re-runs OCR)
    or already-extracted raw_text (preferred, avoids duplicate OCR calls)."""
    if raw_text is None:
        if file_path is None:
            return {"status": "error", "message": "No input provided for MRZ analysis"}
        ocr_result = run_ocr(file_path)
        if ocr_result.get("status") != "completed":
            return {"status": ocr_result.get("status", "error"),
                     "message": "MRZ analysis requires OCR text which was not available"}
        raw_text = ocr_result["raw_text"]

    lines = detect_mrz_lines(raw_text)
    if len(lines) < 2:
        return {"status": "completed", "mrz_found": False,
                "message": "No MRZ block detected in this document"}

    try:
        parsed = parse_td3(lines[0], lines[1])
    except Exception as exc:
        return {"status": "error", "message": f"MRZ parsing failed: {exc}"}

    return {
        "status": "completed",
        "mrz_found": True,
        "valid": parsed["valid"],
        "checks": parsed["checks"],
        "fields": {
            "document_number": parsed["document_number"],
            "surname": parsed["surname"],
            "given_names": parsed["given_names"],
            "nationality": parsed["nationality"],
            "date_of_birth": parsed["date_of_birth"],
            "sex": parsed["sex"],
            "expiry_date": parsed["expiry_date"],
            "personal_number": parsed["personal_number"],
            "issuing_country": parsed["issuing_country"],
        },
    }
