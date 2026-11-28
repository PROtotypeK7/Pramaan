"""
scripts/seed_demo_data.py
Creates three synthetic demo scenarios described in the PRAMAAN spec:
  1. LOW RISK      - internally consistent synthetic passport
  2. TAMPERED      - synthetic document with an injected pixel anomaly
  3. CROSS-IDENTITY- two synthetic identities with similar face embeddings

All data is synthetic and generated locally; no real personal documents
are used or required.

Run: python scripts/seed_demo_data.py
"""
import os
import sys
import uuid

import numpy as np
import cv2

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from config import config
from models import user as user_model
from models import case as case_model
from models import document as document_model
from models import identity as identity_model
from utils.hashing import sha256_of_file
from utils.file_utils import ensure_upload_dirs


def _make_synthetic_document(path: str, text_lines, tamper: bool = False):
    """Render a simple synthetic 'passport-like' image with OpenCV text,
    entirely synthetic - no real document content."""
    img = np.full((600, 900, 3), 235, dtype=np.uint8)
    cv2.rectangle(img, (20, 20), (880, 580), (40, 40, 40), 2)
    y = 80
    for line in text_lines:
        cv2.putText(img, line, (50, y), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (10, 10, 10), 2, cv2.LINE_AA)
        y += 50

    # Fake photo box
    cv2.rectangle(img, (650, 80), (830, 300), (180, 180, 180), -1)
    cv2.putText(img, "PHOTO", (690, 200), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (90, 90, 90), 2)

    if tamper:
        # Inject an artificial region with different noise/compression
        # characteristics to simulate a pasted/edited region.
        region = img[350:450, 100:400].copy()
        noisy = region.astype(np.int16) + np.random.randint(-40, 40, region.shape, dtype=np.int16)
        img[350:450, 100:400] = np.clip(noisy, 0, 255).astype(np.uint8)
        # Re-render this region as a lower-quality JPEG artifact to create
        # a genuine local compression discontinuity.
        sub = img[350:450, 100:400]
        _, enc = cv2.imencode(".jpg", sub, [cv2.IMWRITE_JPEG_QUALITY, 30])
        decoded = cv2.imdecode(enc, cv2.IMREAD_COLOR)
        img[350:450, 100:400] = decoded

    cv2.imwrite(path, img, [cv2.IMWRITE_JPEG_QUALITY, 92])


def main():
    ensure_upload_dirs()

    officer = user_model.find_by_officer_id(config.SEED_OFFICER_ID)
    if not officer:
        print("Demo officer not found. Run scripts/create_admin.py first.")
        sys.exit(1)
    officer_id = officer["_id"]

    demo_dir = os.path.join(config.UPLOAD_FOLDER, "demo")
    os.makedirs(demo_dir, exist_ok=True)

    # --- Scenario 1: LOW RISK ---
    low_risk_path = os.path.join(demo_dir, "scenario1_low_risk.jpg")
    _make_synthetic_document(low_risk_path, [
        "NAME: RAHUL SHARMA",
        "DOB: 12/04/2002",
        "NATIONALITY: IND",
        "No: X1234567",
        "EXP: 12/04/2032",
    ])
    case1 = case_model.create_case(officer_id, priority="NORMAL")
    doc1 = document_model.create_document(
        case1["_id"], "PASSPORT", "scenario1_low_risk.jpg", str(uuid.uuid4()) + ".jpg",
        low_risk_path, "image/jpeg", os.path.getsize(low_risk_path), sha256_of_file(low_risk_path),
    )
    case_model.add_document(case1["_id"], doc1["_id"])
    print(f"Scenario 1 (LOW RISK) created: case {case1['case_number']}")

    # --- Scenario 2: TAMPERED DOCUMENT ---
    tampered_path = os.path.join(demo_dir, "scenario2_tampered.jpg")
    _make_synthetic_document(tampered_path, [
        "NAME: PRIYA VERMA",
        "DOB: 05/09/1998",
        "NATIONALITY: IND",
        "No: Y7654321",
        "EXP: 05/09/2028",
    ], tamper=True)
    case2 = case_model.create_case(officer_id, priority="HIGH")
    doc2 = document_model.create_document(
        case2["_id"], "PASSPORT", "scenario2_tampered.jpg", str(uuid.uuid4()) + ".jpg",
        tampered_path, "image/jpeg", os.path.getsize(tampered_path), sha256_of_file(tampered_path),
    )
    case_model.add_document(case2["_id"], doc2["_id"])
    print(f"Scenario 2 (TAMPERED) created: case {case2['case_number']}")

    # --- Scenario 3: CROSS-IDENTITY ---
    rng = np.random.default_rng(42)
    base_embedding = rng.normal(size=128)
    embedding_a = (base_embedding + rng.normal(scale=0.01, size=128)).tolist()
    embedding_b = (base_embedding + rng.normal(scale=0.01, size=128)).tolist()

    identity_a = identity_model.create_identity(
        "Rahul Sharma", "2002-04-12", "IND", "X1234567", embedding_a
    )
    identity_b = identity_model.create_identity(
        "Rohan Kumar", "2001-11-08", "IND", "Z9988776", embedding_b
    )
    print(f"Scenario 3 (CROSS-IDENTITY) created: identities "
          f"{identity_a['_id']} and {identity_b['_id']} with near-identical synthetic embeddings")

    print("\nDemo data seeding complete.")
    print(f"Case 1: {case1['case_number']} (expect LOW risk)")
    print(f"Case 2: {case2['case_number']} (expect forensic anomaly / elevated risk)")
    print("Run the full verification pipeline via POST /api/verification/run/<case_id> for cases 1 & 2.")


if __name__ == "__main__":
    main()
