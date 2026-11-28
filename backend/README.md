# PRAMAAN Backend — Judge Demo Edition

PRAMAAN is an AI-assisted identity and document screening backend.

## What is now real

1. PaddleOCR (preferred) / EasyOCR fallback for document text.
2. ICAO-style TD3 MRZ parsing and checksum validation.
3. Hybrid pixel forensics: ELA + local variance + edge analysis.
4. **Bundled RandomForest forensic ML model** trained on synthetic document/tampering samples.
5. Optional **SEED** research detector adapter for pixel-level forgery localization.
6. InsightFace `buffalo_l` for face embeddings/comparison, with fallback to `face_recognition`.
7. NetworkX identity graph and cross-identity similarity.
8. Explainable evidence + deterministic risk prioritization.
9. PDF evidence report and audit trail.

## Important claim boundary

The bundled ML model is a **demo-support model trained on synthetic data**. It is not a government-certified forensic detector and must not be described as proof of fraud. The system produces screening signals; an authorized officer makes the final decision.

## Setup

```powershell
cd PRAMAAN\backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

Start MongoDB locally, then:

```powershell
python scripts\create_admin.py
python app.py
```

Health:

```text
GET http://localhost:5000/api/health
```

Login:

```text
POST /api/auth/login
{
  "officer_id": "demo-officer",
  "password": "Demo@12345"
}
```

## Demo flow

1. Login.
2. Upload a synthetic document.
3. POST `/api/verification/run/<case_id>`.
4. Open the returned verification result.
5. Generate a PDF report with `/api/reports/<case_id>/generate`.
6. Use `/api/cases/<case_id>/approve`, `/escalate`, or `/reject` for the officer decision.

### Seed synthetic scenarios

```powershell
python scripts\seed_demo_data.py
```

This creates:
- clean synthetic document,
- synthetic tampered document,
- synthetic cross-identity records.

## SEED optional integration

The official SEED checkpoint is around 1.26 GB and the project uses a custom wrapper. Clone the official repository separately and set:

```env
ENABLE_SEED_MODEL=true
SEED_REPO_PATH=C:\path\to\SEED
```

PRAMAAN remains usable without SEED because the bundled forensic ML model and deterministic pixel analysis are local and lightweight.

## Judge demo recommendation

Use synthetic documents only. Show the annotated forensic image, extracted fields, MRZ consistency, face similarity when a reference face is supplied, identity graph relationships, evidence list, risk prioritization, and PDF report.

Do not claim:
- "fake confirmed"
- exact historical edit timestamp
- government database verification unless an authorized government data source is actually connected.

## Deploy on Render
1. Push this folder to GitHub (never commit `.env`).
2. Create a free MongoDB Atlas cluster, copy the `mongodb+srv://...` URI.
3. Render -> New Web Service -> connect repo -> root directory `PRAMAAN/backend` (or use `render.yaml`).
4. Build: `pip install -r requirements-render.txt` | Start: see `Procfile`.
5. Set env vars: `MONGODB_URI`, `JWT_SECRET_KEY`, `SEED_OFFICER_PASSWORD`, `OCR_ENGINE=none`, `FACE_ENGINE=none`.
6. Check `/api/health` after deploy. Heavy engines (PaddleOCR/InsightFace) need a larger plan.
