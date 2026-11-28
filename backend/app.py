import os
"""PRAMAAN Flask application entry point."""
import logging
from flask import Flask, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from werkzeug.exceptions import RequestEntityTooLarge

from config import config
from utils.file_utils import ensure_upload_dirs

def create_app():
    app = Flask(__name__)
    app.config["MAX_CONTENT_LENGTH"] = config.MAX_CONTENT_LENGTH
    app.config["JWT_SECRET_KEY"] = config.JWT_SECRET_KEY
    CORS(app, resources={r"/api/*": {"origins": "*"}})
    JWTManager(app)
    ensure_upload_dirs()

    from routes.auth import auth_bp
    from routes.verification import verification_bp
    from routes.cases import cases_bp
    from routes.identity import identity_bp
    from routes.dashboard import dashboard_bp
    from routes.analytics import analytics_bp
    from routes.reports import reports_bp

    for bp in (auth_bp, verification_bp, cases_bp, identity_bp, dashboard_bp, analytics_bp, reports_bp):
        app.register_blueprint(bp)

    @app.after_request
    def security_headers(response):
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "no-referrer"
        return response

    @app.errorhandler(RequestEntityTooLarge)
    def too_large(_):
        return jsonify({"success": False, "error": {"code":"PAYLOAD_TOO_LARGE","message":"File exceeds maximum size"}}), 413

    @app.get("/")
    def index():
        return jsonify({
            "name":"PRAMAAN",
            "description":"AI-Assisted Identity & Document Screening System",
            "version":"2.0-demo",
            "modules":["PaddleOCR","MRZ validation","Pixel Forensics + ML","InsightFace","Identity Graph","Explainable Risk"]
        })

    @app.get("/api/health")
    def health():
        health = {"api":"ok","mongodb":"unknown","ocr":"unknown","face":"unknown","forensic_ml":"unknown"}
        try:
            from db import ping
            ping(); health["mongodb"]="ok"
        except Exception as exc:
            health["mongodb"]="unavailable"
            health["mongodb_message"]=str(exc)
        try:
            from services.ocr_service import is_available
            health["ocr"]="available" if is_available() else "unavailable"
        except Exception:
            health["ocr"]="unavailable"
        try:
            from services.face_verification import is_available
            health["face"]="available" if is_available() else "unavailable"
        except Exception:
            health["face"]="unavailable"
        try:
            from services.ml_model_service import is_available
            health["forensic_ml"]="available" if is_available() else "unavailable"
        except Exception:
            health["forensic_ml"]="unavailable"
        return jsonify(health)

    logging.basicConfig(level=logging.INFO)
    return app

app = create_app()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=config.PORT, debug=(os.getenv("FLASK_ENV", "development") == "development"))
