"""
models/document.py
Uploaded document metadata persistence. Original filenames are never used
for storage; only stored_filename (UUID-based) touches the filesystem.
"""
import uuid
from datetime import datetime
from typing import Optional


from db import db


def create_document(case_id: str, document_type: str, original_filename: str,
                     stored_filename: str, file_path: str, mime_type: str,
                     file_size: int, sha256: str) -> dict:
    document = {
        "_id": str(uuid.uuid4()),
        "case_id": case_id,
        "document_type": document_type,
        "original_filename": original_filename,
        "stored_filename": stored_filename,
        "file_path": file_path,
        "mime_type": mime_type,
        "file_size": file_size,
        "sha256": sha256,
        "upload_time": datetime.utcnow(),
        "extracted_fields": {},
        "mrz_data": {},
        "preprocessing_metadata": {},
    }
    db.documents.insert_one(document)
    return document


def get_document(document_id: str) -> Optional[dict]:
    return db.documents.find_one({"_id": document_id})


def list_documents_for_case(case_id: str) -> list:
    return list(db.documents.find({"case_id": case_id}))


def update_extracted_fields(document_id: str, fields: dict):
    db.documents.update_one({"_id": document_id}, {"$set": {"extracted_fields": fields}})


def update_mrz_data(document_id: str, mrz_data: dict):
    db.documents.update_one({"_id": document_id}, {"$set": {"mrz_data": mrz_data}})


def update_preprocessing_metadata(document_id: str, metadata: dict):
    db.documents.update_one({"_id": document_id}, {"$set": {"preprocessing_metadata": metadata}})
