"""
routes/auth.py
Login / current-user / logout endpoints backed by JWT.
"""
from flask import Blueprint, request
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity, get_jwt

from models import user as user_model
from services.audit_service import log_action
from utils.response import success, error
from utils.validation import require_fields

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


@auth_bp.route("/login", methods=["POST"])
def login():
    payload = request.get_json(silent=True) or {}
    missing = require_fields(payload, ["officer_id", "password"])
    if missing:
        return error("VALIDATION_ERROR", f"Missing fields: {', '.join(missing)}", 422)

    user = user_model.authenticate(payload["officer_id"], payload["password"])
    if not user:
        log_action(None, "LOGIN_FAILED", metadata={"officer_id": payload["officer_id"]})
        return error("INVALID_CREDENTIALS", "Invalid officer ID or password", 401)

    token = create_access_token(
        identity=user["_id"],
        additional_claims={"role": user["role"], "officer_id": user["officer_id"]},
    )
    log_action(user["_id"], "LOGIN")
    return success({"token": token, "user": user_model.public_user(user)}, "Login successful")


@auth_bp.route("/me", methods=["GET"])
@jwt_required()
def me():
    user_id = get_jwt_identity()
    user = user_model.find_by_id(user_id)
    if not user:
        return error("NOT_FOUND", "User not found", 404)
    return success(user_model.public_user(user))


@auth_bp.route("/logout", methods=["POST"])
@jwt_required()
def logout():
    user_id = get_jwt_identity()
    log_action(user_id, "LOGOUT")
    # Stateless JWT: logout is enforced client-side by discarding the token.
    return success(message="Logged out")
