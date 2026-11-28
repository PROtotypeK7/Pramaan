"""
services/evidence_engine.py
USP 3 (part 1) - Explainable Evidence Layer. Aggregates findings from
every module into a structured, human-readable evidence list answering
WHAT / WHERE / WHY, plus a recommended action.
"""
import uuid
from typing import List


def _evidence_item(module: str, category: str, severity: str, confidence: float,
                    description: str, affected_field=None, affected_region=None,
                    supporting_data=None) -> dict:
    return {
        "evidence_id": str(uuid.uuid4()),
        "module": module,
        "category": category,
        "severity": severity,
        "confidence": confidence,
        "description": description,
        "affected_field": affected_field,
        "affected_region": affected_region,
        "supporting_data": supporting_data or {},
    }


def build_evidence(validation_result: dict, forensics_result: dict, face_result: dict,
                    identity_findings: List[dict], risk_result: dict) -> dict:
    items = []

    for finding in (validation_result or {}).get("findings", []):
        items.append(_evidence_item(
            module="document_validation", category=finding["type"], severity=finding["severity"],
            confidence=0.9, description=finding["description"], affected_field=finding.get("field"),
        ))

    if forensics_result and forensics_result.get("status") == "completed":
        for region in forensics_result.get("suspicious_regions", []):
            items.append(_evidence_item(
                module="pixel_forensics", category="FORENSIC_ANOMALY", severity=region["severity"],
                confidence=region["anomaly_score"],
                description=f"Potential manipulation indicators: {', '.join(region['indicators'])}",
                affected_region=region["region"], supporting_data={"indicators": region["indicators"]},
            ))
        for match in forensics_result.get("copy_move_indicators", []):
            items.append(_evidence_item(
                module="pixel_forensics", category="COPY_MOVE_INDICATOR", severity="MEDIUM",
                confidence=0.5, description="Two regions show near-duplicate pixel content, "
                                             "a possible indicator of copy-paste editing.",
                supporting_data=match,
            ))

    if face_result and face_result.get("status") == "completed":
        if face_result.get("match") is False:
            items.append(_evidence_item(
                module="face_verification", category="FACE_MISMATCH", severity="HIGH",
                confidence=1 - face_result.get("similarity", 0),
                description=f"Face similarity ({face_result.get('similarity')}) fell below the "
                             f"configured match threshold ({face_result.get('threshold_used')}).",
            ))
        elif face_result.get("face_detected") is False:
            items.append(_evidence_item(
                module="face_verification", category="FACE_NOT_DETECTED", severity="MEDIUM",
                confidence=0.6, description="No face could be detected in the supplied image(s).",
            ))

    for finding in identity_findings or []:
        items.append(_evidence_item(
            module="identity_graph", category=finding["type"], severity=finding.get("severity", "MEDIUM"),
            confidence=finding.get("similarity", 0.5),
            description=finding["explanation"],
            supporting_data={"identity_a": finding["identity_a"], "identity_b": finding["identity_b"]},
        ))

    summary_lines = [f"RISK: {risk_result.get('risk_level', 'UNKNOWN')}", "", "Evidence:"]
    for idx, item in enumerate(items, start=1):
        summary_lines.append(f"{idx}. {item['description']}")
    if not items:
        summary_lines.append("No significant findings were detected by the automated modules.")

    return {
        "status": "completed",
        "items": items,
        "what": [i["category"] for i in items],
        "where": [i["affected_field"] or i["affected_region"] for i in items if i.get("affected_field") or i.get("affected_region")],
        "why": [i["description"] for i in items],
        "recommended_action": risk_result.get("recommendation", "Manual officer review recommended."),
        "summary_text": "\n".join(summary_lines),
    }
