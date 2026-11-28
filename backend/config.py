"""Central configuration for PRAMAAN."""
import os
from dotenv import load_dotenv

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
load_dotenv(os.path.join(BASE_DIR, ".env"))

def _bool(name, default=False):
    return os.getenv(name, str(default)).strip().lower() in ("1","true","yes","on")

class Config:
    PORT = int(os.getenv("PORT","5000"))
    MONGODB_URI = os.getenv("MONGODB_URI","mongodb://localhost:27017/")
    DATABASE_NAME = os.getenv("DATABASE_NAME","pramaan")
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY","CHANGE_THIS_SECRET_IN_ENV")
    UPLOAD_FOLDER = os.path.join(BASE_DIR, os.getenv("UPLOAD_FOLDER","uploads"))
    REPORT_FOLDER = os.path.join(BASE_DIR, os.getenv("REPORT_FOLDER","reports"))
    MAX_FILE_SIZE_MB = int(os.getenv("MAX_FILE_SIZE_MB","10"))
    MAX_CONTENT_LENGTH = MAX_FILE_SIZE_MB * 1024 * 1024
    ALLOWED_EXTENSIONS = {"jpg","jpeg","png","pdf"}

    OCR_ENGINE = os.getenv("OCR_ENGINE","paddleocr").lower()
    FACE_ENGINE = os.getenv("FACE_ENGINE","insightface").lower()
    ENABLE_FORENSICS = _bool("ENABLE_FORENSICS", True)
    ENABLE_FACE_VERIFICATION = _bool("ENABLE_FACE_VERIFICATION", True)
    ENABLE_IDENTITY_GRAPH = _bool("ENABLE_IDENTITY_GRAPH", True)
    ENABLE_FORENSIC_ML = _bool("ENABLE_FORENSIC_ML", True)
    ENABLE_SEED_MODEL = _bool("ENABLE_SEED_MODEL", False)
    SEED_REPO_PATH = os.getenv("SEED_REPO_PATH","")
    FORENSIC_MODEL_PATH = os.path.join(BASE_DIR, "ml_models", "forensic_rf.joblib")
    FACE_MATCH_THRESHOLD = float(os.getenv("FACE_MATCH_THRESHOLD","0.55"))
    IDENTITY_COLLISION_THRESHOLD = float(os.getenv("IDENTITY_COLLISION_THRESHOLD","0.88"))
    SEED_OFFICER_ID = os.getenv("SEED_OFFICER_ID","demo-officer")
    SEED_OFFICER_PASSWORD = os.getenv("SEED_OFFICER_PASSWORD","Demo@12345")

config = Config()
