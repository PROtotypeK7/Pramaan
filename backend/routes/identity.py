"""
routes/identity.py
Identity graph query and search endpoints.
"""
from flask import Blueprint, request
from flask_jwt_extended import jwt_required, get_jwt_identity

from models import identity as identity_model
from services import identity_graph
from services.audit_service import log_action
from utils.response import success, error

identity_bp = Blueprint("identity", __name__, url_prefix="/api/identity")


def _serialize_identity(identity: dict) -> dict:
    return {
        "identity_id": identity["_id"],
        "name": identity.get("name"),
        "dob": identity.get("dob"),
        "nationality": identity.get("nationality"),
        "document_number": identity.get("document_number"),
        "has_face_embedding": bool(identity.get("face_embedding")),
        "created_at": identity.get("created_at"),
    }


@identity_bp.route("/<identity_id>", methods=["GET"])
@jwt_required()
def get_identity(identity_id):
    user_id = get_jwt_identity()
    identity = identity_model.get_identity(identity_id)
    if not identity:
        return error("NOT_FOUND", "Identity not found", 404)
    log_action(user_id, "IDENTITY_GRAPH_QUERY", metadata={"identity_id": identity_id})
    return success(_serialize_identity(identity))


@identity_bp.route("/<identity_id>/graph", methods=["GET"])
@jwt_required()
def get_identity_graph(identity_id):
    user_id = get_jwt_identity()
    identity = identity_model.get_identity(identity_id)
    if not identity:
        return error("NOT_FOUND", "Identity not found", 404)
    log_action(user_id, "IDENTITY_GRAPH_QUERY", metadata={"identity_id": identity_id, "type": "subgraph"})
    return success(identity_graph.get_identity_subgraph(identity_id))


@identity_bp.route("/collisions", methods=["GET"])
@jwt_required()
def list_collisions():
    return success(identity_graph.list_all_collisions())


@identity_bp.route("/search", methods=["POST"])
@jwt_required()
def search_identity():
    user_id = get_jwt_identity()
    payload = request.get_json(silent=True) or {}
    results = identity_model.search_identities(
        name=payload.get("name"), dob=payload.get("dob"),
        document_number=payload.get("document_number"),
    )
    log_action(user_id, "IDENTITY_GRAPH_QUERY", metadata={"type": "search", "query": payload})
    return success([_serialize_identity(i) for i in results])
