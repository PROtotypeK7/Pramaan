"""Optional adapter for the research SEED document-forgery detector.

SEED is intentionally opt-in because its released checkpoint is ~1.26 GB and
the official repo uses a custom model wrapper. Set ENABLE_SEED_MODEL=true and
SEED_REPO_PATH to a local clone of https://github.com/KahimWong/SEED.
"""
import os, logging
from config import config
logger=logging.getLogger("pramaan.seed")

def analyze(image_path):
    if not config.ENABLE_SEED_MODEL:
        return {"status":"unavailable","message":"SEED disabled; using bundled forensic ML + pixel analysis"}
    repo=config.SEED_REPO_PATH
    if not repo or not os.path.isdir(repo):
        return {"status":"unavailable","message":"SEED_REPO_PATH is not configured"}
    try:
        import sys
        if repo not in sys.path:
            sys.path.insert(0,repo)
        from model.hf_wrapper import EoMTForTamperingDetection
        # Full SEED inference is intentionally isolated because preprocessing
        # and checkpoint loading are repository-specific.
        return {"status":"available","message":"SEED adapter located; connect repository-specific preprocessing/inference here"}
    except Exception as exc:
        return {"status":"error","message":f"SEED adapter unavailable: {exc}"}
