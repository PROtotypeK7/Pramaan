"""tests/test_risk.py - deterministic risk scoring."""
from services.risk_engine import compute_risk


def test_clean_document_is_low_risk():
    result = compute_risk(
        validation_result={"findings": []},
        forensics_result={"status": "completed", "suspicious_regions": [], "overall_severity": "LOW"},
        face_result={"status": "completed", "face_detected": True, "match": True, "similarity": 0.95},
        identity_findings=[],
        ocr_result={"status": "completed"},
    )
    assert result["risk_level"] == "LOW"
    assert result["risk_score"] == 0


def test_multiple_high_severity_signals_raise_risk_level():
    result = compute_risk(
        validation_result={"findings": [{"type": "MRZ_CHECKSUM_FAILURE", "field": None,
                                          "severity": "HIGH", "description": "bad checksum"}]},
        forensics_result={"status": "completed",
                           "suspicious_regions": [{"anomaly_score": 0.8}],
                           "overall_severity": "HIGH"},
        face_result={"status": "completed", "face_detected": True, "match": False, "similarity": 0.2,
                     "threshold_used": 0.6},
        identity_findings=[{"type": "POTENTIAL_IDENTITY_COLLISION", "severity": "HIGH",
                              "explanation": "collision", "identity_a": "a", "identity_b": "b"}],
        ocr_result={"status": "completed"},
    )
    assert result["risk_level"] in ("HIGH", "CRITICAL")
    assert result["risk_score"] > 50
