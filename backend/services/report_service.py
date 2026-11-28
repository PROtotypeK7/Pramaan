"""
services/report_service.py
Generates the professional PRAMAAN PDF verification report using ReportLab.
Clearly separates SYSTEM FINDINGS from the OFFICER DECISION.
"""
import os
from datetime import datetime

from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image as RLImage, PageBreak
)

from config import config

_styles = getSampleStyleSheet()
_styles.add(ParagraphStyle(name="PramaanTitle", fontSize=20, leading=24, spaceAfter=6,
                            textColor=colors.HexColor("#0B2545"), fontName="Helvetica-Bold"))
_styles.add(ParagraphStyle(name="SectionHeader", fontSize=13, leading=16, spaceBefore=14, spaceAfter=6,
                            textColor=colors.HexColor("#0B2545"), fontName="Helvetica-Bold"))
_styles.add(ParagraphStyle(name="Body", fontSize=9.5, leading=13))
_styles.add(ParagraphStyle(name="Disclaimer", fontSize=8, leading=11, textColor=colors.grey))


def _finding_table(rows, headers):
    data = [headers] + rows
    table = Table(data, repeatRows=1, colWidths=None)
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0B2545")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTSIZE", (0, 0), (-1, -1), 8),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CCCCCC")),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F5F7FA")]),
    ]))
    return table


def generate_report(case: dict, verification_result: dict, officer: dict) -> str:
    os.makedirs(config.REPORT_FOLDER, exist_ok=True)
    out_path = os.path.join(config.REPORT_FOLDER, f"{case['case_number']}_report.pdf")

    doc = SimpleDocTemplate(out_path, pagesize=A4,
                             leftMargin=18 * mm, rightMargin=18 * mm,
                             topMargin=16 * mm, bottomMargin=16 * mm)
    story = []

    story.append(Paragraph("PRAMAAN", _styles["PramaanTitle"]))
    story.append(Paragraph("AI-Assisted Identity &amp; Document Screening Report", _styles["Body"]))
    story.append(Spacer(1, 10))

    meta_rows = [
        ["Case Number", case.get("case_number", "-")],
        ["Officer", officer.get("name", "-") + f" ({officer.get('officer_id', '-')})"],
        ["Generated On", datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC")],
        ["Risk Level", case.get("risk_level") or "PENDING"],
        ["Risk Score", str(case.get("risk_score")) if case.get("risk_score") is not None else "-"],
    ]
    story.append(_finding_table(meta_rows, ["Field", "Value"]))

    story.append(Paragraph("SYSTEM FINDINGS", _styles["SectionHeader"]))
    story.append(Paragraph(
        "The following findings were produced automatically by PRAMAAN's screening pipeline. "
        "They are decision-support signals only, not a determination of guilt or document validity.",
        _styles["Body"]))

    ocr = verification_result.get("ocr", {})
    story.append(Paragraph("OCR Findings", _styles["SectionHeader"]))
    story.append(Paragraph(f"Status: {ocr.get('status', 'N/A')}", _styles["Body"]))
    if ocr.get("fields"):
        rows = [[k, str(v)] for k, v in ocr["fields"].items()]
        story.append(_finding_table(rows, ["Field", "Extracted Value"]))

    mrz = verification_result.get("mrz", {})
    story.append(Paragraph("MRZ Findings", _styles["SectionHeader"]))
    story.append(Paragraph(
        f"Status: {mrz.get('status', 'N/A')} | MRZ Found: {mrz.get('mrz_found', 'N/A')} | "
        f"Valid: {mrz.get('valid', 'N/A')}", _styles["Body"]))

    validation = verification_result.get("validation", {})
    story.append(Paragraph("Document Validation", _styles["SectionHeader"]))
    findings = validation.get("findings", [])
    if findings:
        rows = [[f["type"], f.get("field") or "-", f["severity"], f["description"]] for f in findings]
        story.append(_finding_table(rows, ["Type", "Field", "Severity", "Description"]))
    else:
        story.append(Paragraph("No validation inconsistencies detected.", _styles["Body"]))

    forensics = verification_result.get("forensics", {})
    story.append(Paragraph("Pixel-Level Forensic Findings", _styles["SectionHeader"]))
    story.append(Paragraph(f"Status: {forensics.get('status', 'N/A')} | "
                            f"Overall severity: {forensics.get('overall_severity', 'N/A')}", _styles["Body"]))
    regions = forensics.get("suspicious_regions", [])
    if regions:
        rows = [[str(r["region"]), r["severity"], str(r["anomaly_score"]), ", ".join(r["indicators"])]
                for r in regions]
        story.append(_finding_table(rows, ["Region", "Severity", "Score", "Indicators"]))
    annotated = forensics.get("annotated_image_path")
    if annotated and os.path.exists(annotated):
        story.append(Spacer(1, 6))
        story.append(RLImage(annotated, width=150 * mm, height=100 * mm, kind="proportional"))

    face = verification_result.get("face_verification", {})
    story.append(Paragraph("Face Verification", _styles["SectionHeader"]))
    story.append(Paragraph(
        f"Status: {face.get('status', 'N/A')} | Match: {face.get('match', 'N/A')} | "
        f"Similarity: {face.get('similarity', 'N/A')}", _styles["Body"]))

    identity = verification_result.get("identity_graph", {})
    story.append(Paragraph("Identity Graph Findings", _styles["SectionHeader"]))
    collisions = identity.get("findings", []) if isinstance(identity, dict) else []
    if collisions:
        rows = [[c["type"], c["severity"], str(c.get("similarity", "-")), c["explanation"]] for c in collisions]
        story.append(_finding_table(rows, ["Type", "Severity", "Similarity", "Explanation"]))
    else:
        story.append(Paragraph("No cross-identity anomalies detected.", _styles["Body"]))

    risk = verification_result.get("risk", {})
    story.append(Paragraph("Risk Assessment", _styles["SectionHeader"]))
    story.append(Paragraph(
        f"Risk Score: {risk.get('risk_score', 'N/A')} | Risk Level: {risk.get('risk_level', 'N/A')}",
        _styles["Body"]))
    story.append(Paragraph(risk.get("recommendation", ""), _styles["Body"]))

    evidence = verification_result.get("evidence", {})
    story.append(Paragraph("Explainable Evidence", _styles["SectionHeader"]))
    story.append(Paragraph((evidence.get("summary_text") or "").replace("\n", "<br/>"), _styles["Body"]))

    timeline = verification_result.get("timeline", {})
    story.append(Paragraph(timeline.get("label", "Probable Forensic Timeline"), _styles["SectionHeader"]))
    for event in timeline.get("events", []):
        story.append(Paragraph(f"{event['timestamp']} — {event['event']}: {event['description']}",
                                _styles["Body"]))

    story.append(PageBreak())
    story.append(Paragraph("OFFICER DECISION", _styles["SectionHeader"]))
    story.append(Paragraph(
        f"Final Decision: {case.get('final_decision', 'PENDING')}", _styles["Body"]))
    story.append(Paragraph(
        "This decision was made by the authorized officer named above and is separate from, "
        "and takes precedence over, the automated system findings.", _styles["Body"]))

    story.append(Spacer(1, 16))
    story.append(Paragraph(
        "DISCLAIMER: PRAMAAN is an officer-assistance screening tool. It does not autonomously "
        "declare documents fake or individuals fraudulent. Pixel forensics cannot guarantee "
        "detection of every manipulation; face recognition can produce false positives/negatives; "
        "the risk score is a prioritization aid, not proof of fraud. The final decision rests "
        "solely with the authorized human officer.", _styles["Disclaimer"]))

    doc.build(story)
    return out_path
