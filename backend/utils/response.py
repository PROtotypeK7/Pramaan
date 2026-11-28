"""
utils/response.py
Consistent success/error API response envelopes used across all routes.
"""
from typing import Any, Optional
from flask import jsonify


def success(data: Any = None, message: str = "OK", status_code: int = 200):
    payload = {"success": True, "data": data if data is not None else {}, "message": message}
    return jsonify(payload), status_code


def error(code: str, message: str, status_code: int = 400, details: Optional[Any] = None):
    err = {"code": code, "message": message}
    if details is not None:
        err["details"] = details
    return jsonify({"success": False, "error": err}), status_code
