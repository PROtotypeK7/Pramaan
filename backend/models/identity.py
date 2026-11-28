"""
models/identity.py
Persistence for identity records and identity relationships used by the
Identity Graph. Synthetic/authorized demo data only.
"""
import uuid
from datetime import datetime
from typing import Optional

from db import db


def create_identity(name: str, dob: Optional[str], nationality: Optional[str],
                     document_number: Optional[str], face_embedding: Optional[list],
                     case_id: Optional[str] = None) -> dict:
    identity = {
        "_id": str(uuid.uuid4()),
        "name": name,
        "dob": dob,
        "nationality": nationality,
        "document_number": document_number,
        "face_embedding": face_embedding,
        "case_id": case_id,
        "created_at": datetime.utcnow(),
    }
    db.identities.insert_one(identity)
    return identity


def get_identity(identity_id: str) -> Optional[dict]:
    return db.identities.find_one({"_id": identity_id})


def list_identities(limit: int = 200) -> list:
    return list(db.identities.find({}).limit(limit))


def search_identities(name: Optional[str] = None, dob: Optional[str] = None,
                       document_number: Optional[str] = None) -> list:
    query = {}
    if name:
        query["name"] = {"$regex": name, "$options": "i"}
    if dob:
        query["dob"] = dob
    if document_number:
        query["document_number"] = document_number
    return list(db.identities.find(query).limit(100))


def create_relationship(identity_a: str, identity_b: str, relation_type: str,
                         similarity: Optional[float], explanation: str) -> dict:
    relationship = {
        "_id": str(uuid.uuid4()),
        "identity_a": identity_a,
        "identity_b": identity_b,
        "relation_type": relation_type,
        "similarity": similarity,
        "explanation": explanation,
        "created_at": datetime.utcnow(),
    }
    db.identity_relationships.insert_one(relationship)
    return relationship


def list_relationships_for_identity(identity_id: str) -> list:
    return list(
        db.identity_relationships.find(
            {"$or": [{"identity_a": identity_id}, {"identity_b": identity_id}]}
        )
    )


def list_all_relationships() -> list:
    return list(db.identity_relationships.find({}))
