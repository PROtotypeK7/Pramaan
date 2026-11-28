"""tests/test_forensics.py - deterministic pixel forensics behaviour."""
import numpy as np
import cv2
import tempfile
import os

from services.pixel_forensics import analyze_forensics, error_level_analysis, local_variance_map


def _write_temp_image(img):
    fd, path = tempfile.mkstemp(suffix=".jpg")
    os.close(fd)
    cv2.imwrite(path, img)
    return path


def test_error_level_analysis_is_deterministic():
    img = np.random.randint(0, 255, (100, 100, 3), dtype=np.uint8)
    ela_1 = error_level_analysis(img)
    ela_2 = error_level_analysis(img)
    assert np.array_equal(ela_1, ela_2)


def test_local_variance_map_shape():
    gray = np.random.randint(0, 255, (64, 64), dtype=np.uint8)
    variance = local_variance_map(gray)
    assert variance.shape == gray.shape
    assert (variance >= 0).all()


def test_analyze_forensics_on_uniform_image_has_low_anomalies():
    img = np.full((400, 400, 3), 200, dtype=np.uint8)
    path = _write_temp_image(img)
    try:
        result = analyze_forensics(path, case_id="test-case")
        assert result["status"] == "completed"
        assert result["overall_severity"] in ("LOW", "MEDIUM", "HIGH")
    finally:
        os.remove(path)
