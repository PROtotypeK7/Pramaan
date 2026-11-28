"""Audit helper."""
from flask import has_request_context, request
from models.audit import write_audit

def log_action(user_id, action, case_id=None, metadata=None):
    ip = request.remote_addr if has_request_context() else None
    try:
        return write_audit(user_id, action, case_id=case_id, ip_address=ip, metadata=metadata or {})
    except Exception:
        # Audit failure must not fabricate a successful audit event.
        return None
