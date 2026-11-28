"""
models/user.py
User (officer/admin/supervisor) persistence helpers.
"""
import uuid
from datetime import datetime
from typing import Optional

from db import db
from utils.hashing import hash_password, verify_password

VALID_ROLES = ("admin", "officer", "supervisor")


def create_user(officer_id: str, name: str, email: str, password: str, role: str = "officer") -> dict:
    if role not in VALID_ROLES:
        raise ValueError(f"Invalid role: {role}")

    user = {
        "_id": str(uuid.uuid4()),
        "officer_id": officer_id,
        "name": name,
        "email": email,
        "password_hash": hash_password(password),
        "role": role,
        "status": "ACTIVE",
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow(),
        "last_login": None,
    }
    db.users.insert_one(user)
    return public_user(user)


def find_by_officer_id(officer_id: str) -> Optional[dict]:
    return db.users.find_one({"officer_id": officer_id})


def find_by_id(user_id: str) -> Optional[dict]:
    return db.users.find_one({"_id": user_id})


def authenticate(officer_id: str, password: str) -> Optional[dict]:
    user = find_by_officer_id(officer_id)
    if not user or user.get("status") != "ACTIVE":
        return None
    if not verify_password(password, user["password_hash"]):
        return None
    db.users.update_one({"_id": user["_id"]}, {"$set": {"last_login": datetime.utcnow()}})
    return user


def public_user(user: dict) -> dict:
    """Strip sensitive fields (password hash) before returning to clients."""
    return {
        "id": user["_id"],
        "officer_id": user["officer_id"],
        "name": user["name"],
        "email": user.get("email"),
        "role": user["role"],
        "status": user["status"],
        "created_at": user["created_at"],
        "last_login": user.get("last_login"),
    }
