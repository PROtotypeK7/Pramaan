"""
services/risk_engine.py
Deterministic, configurable risk scoring engine. Combines signals from
every pipeline module into a bounded risk score - never random values,
never a fabricated verdict. The score is explicitly a screening /
prioritization aid, not proof of fraud.
"""
from typing import List

# Configurable signal weights. Kept as plain data so they can later be
# externalized to a config file / admin-managed collection.
SIGNAL_WEIGHTS = {
    "MRZ_CHECKSUM_FAILURE": 25,
    "FIELD_INCONSISTENCY": 15,
    "IMPLAUSIBLE_DATE": 15,
    "EXPIRED_DOCUMENT": 8,
    "MISSING_FIELD": 4,
    "FORENSIC_ANOMALY_HIGH": 30,
    "FORENSIC_ANOMALY_MEDIUM": 15,
    "FORENSIC_ANOMALY_LOW": 5,
    "FACE_MISMATCH": 30,
    "FACE_NOT_DETECTED": 10,
    "IDENTITY_COLLISION_HIGH": 35,
    "IDENTITY_COLLISION_MEDIUM": 18,
    "OCR_UNAVAILABLE": 5,
}

MAX_SCORE = 100


def _level_for_score(score: float) -> str:
    if score >= 70:
        return "CRITICAL"
    if score >= 45:
        return "HIGH"
    if score >= 20:
        return "MEDIUM"
    return "LOW"


def compute_risk(validation_result: dict, forensics_result: dict,
                  face_result: dict, identity_findings: List[dict],
                  ocr_result: dict) -> dict:
    signals = []
    score = 0.0

    for finding in (validation_result or {}).get("findings", []):
        weight = SIGNAL_WEIGHTS.get(finding["type"], 5)
        score += weight
        signals.append({"source": "validation", "type": finding["type"],
                         "severity": finding["severity"], "weight": weight,
                         "description": finding["description"]})

    if forensics_result and forensics_result.get("status") == "completed":
        severity = forensics_result.get("overall_severity", "LOW")
        key = f"FORENSIC_ANOMALY_{severity}"
        weight = SIGNAL_WEIGHTS.get(key, 0)
        if forensics_result.get("suspicious_regions"):
            score += weight
            signals.append({"source": "forensics", "type": key, "severity": severity,
                             "weight": weight,
                             "description": f"{len(forensics_result['suspicious_regions'])} suspicious "
                                            f"region(s) detected with max anomaly score "
                                            f"{forensics_result.get('overall_anomaly_score')}"})

    if face_result and face_result.get("status") == "completed":
        if face_result.get("face_detected") is False:
            weight = SIGNAL_WEIGHTS["FACE_NOT_DETECTED"]
            score += weight
            signals.append({"source": "face_verification", "type": "FACE_NOT_DETECTED",
                             "severity": "MEDIUM", "weight": weight,
                             "description": "No face could be detected for comparison"})
        elif face_result.get("match") is False:
            weight = SIGNAL_WEIGHTS["FACE_MISMATCH"]
            score += weight
            signals.append({"source": "face_verification", "type": "FACE_MISMATCH",
                             "severity": "HIGH", "weight": weight,
                             "description": f"Face similarity {face_result.get('similarity')} is below "
                                            f"the configured threshold {face_result.get('threshold_used')}"})

    for finding in identity_findings or []:
        key = f"IDENTITY_COLLISION_{finding.get('severity', 'MEDIUM')}"
        weight = SIGNAL_WEIGHTS.get(key, 15)
        score += weight
        signals.append({"source": "identity_graph", "type": finding["type"],
                         "severity": finding.get("severity", "MEDIUM"), "weight": weight,
                         "description": finding["explanation"]})

    if ocr_result and ocr_result.get("status") in ("unavailable", "error"):
        weight = SIGNAL_WEIGHTS["OCR_UNAVAILABLE"]
        score += weight
        signals.append({"source": "ocr", "type": "OCR_UNAVAILABLE", "severity": "LOW",
                         "weight": weight, "description": "OCR module did not complete successfully"})

    score = min(score, MAX_SCORE)
    level = _level_for_score(score)

    recommendation = {
        "LOW": "Routine processing. No elevated signals detected.",
        "MEDIUM": "Recommend a closer manual review of flagged fields/regions before clearing.",
        "HIGH": "Recommend escalation to a supervisor and secondary manual inspection.",
        "CRITICAL": "Recommend immediate escalation; do not clear without supervisor review.",
    }[level]

    return {
        "status": "completed",
        "risk_score": round(score, 2),
        "risk_level": level,
        "signals": signals,
        "recommendation": recommendation,
        "disclaimer": "This score is a screening/prioritization aid, not proof of fraud. "
                       "The final decision remains with the authorized officer.",
    }
