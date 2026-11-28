"""tests/test_pipeline.py - end-to-end smoke test for the orchestrator's
error handling when inputs are missing (does not require MongoDB/live
services to be configured)."""
from services.verification_pipeline import run_pipeline


def test_run_pipeline_missing_case_returns_error():
    result = run_pipeline("nonexistent-case", "nonexistent-doc")
    assert result["status"] == "error"
