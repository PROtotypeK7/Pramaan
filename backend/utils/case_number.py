"""
utils/case_number.py
Generates human-readable, sortable case numbers, e.g. PRM-20260914-0007.
"""
from datetime import datetime


def generate_case_number(sequence: int) -> str:
    date_part = datetime.utcnow().strftime("%Y%m%d")
    return f"PRM-{date_part}-{sequence:04d}"
