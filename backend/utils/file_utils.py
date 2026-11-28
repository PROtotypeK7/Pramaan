"""
utils/file_utils.py
Secure file handling helpers: extension/MIME/magic-byte validation and
UUID-based secure filename generation. Uploaded documents are never stored
under their original filename.
"""
import os
import uuid
from typing import Optional, Tuple

from werkzeug.utils import secure_filename

from config import config

# Magic byte signatures for the file types PRAMAAN accepts.
_MAGIC_SIGNATURES = {
    b"\xff\xd8\xff": "jpg",           # JPEG
    b"\x89PNG\r\n\x1a\n": "png",      # PNG
    b"%PDF-": "pdf",                  # PDF
}


def allowed_extension(filename: str) -> bool:
    if "." not in filename:
        return False
    ext = filename.rsplit(".", 1)[1].lower()
    return ext in config.ALLOWED_EXTENSIONS


def detect_file_type_by_magic_bytes(file_path: str) -> Optional[str]:
    """Sniff the first bytes of the file to confirm its real type,
    independent of the extension/MIME type the client claims."""
    try:
        with open(file_path, "rb") as f:
            header = f.read(16)
    except OSError:
        return None

    for signature, file_type in _MAGIC_SIGNATURES.items():
        if header.startswith(signature):
            return file_type
    return None


def generate_secure_filename(original_filename: str) -> Tuple[str, str]:
    """Return (stored_filename, extension) using a UUID so the original
    filename is never used for storage on disk."""
    safe_original = secure_filename(original_filename) or "document"
    ext = safe_original.rsplit(".", 1)[-1].lower() if "." in safe_original else "bin"
    stored_filename = f"{uuid.uuid4().hex}.{ext}"
    return stored_filename, ext


def ensure_upload_dirs():
    os.makedirs(config.UPLOAD_FOLDER, exist_ok=True)
    os.makedirs(os.path.join(config.UPLOAD_FOLDER, "forensics"), exist_ok=True)
    os.makedirs(config.REPORT_FOLDER, exist_ok=True)
