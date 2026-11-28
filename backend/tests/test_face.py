"""tests/test_face.py - face verification module behaviour, engine-optional."""
from services import face_verification


def test_is_available_returns_bool():
    assert isinstance(face_verification.is_available(), bool)


def test_cosine_similarity_identical_vectors():
    v = [0.1, 0.2, 0.3, 0.4]
    assert abs(face_verification.cosine_similarity(v, v) - 1.0) < 1e-6


def test_cosine_similarity_orthogonal_vectors():
    a = [1, 0]
    b = [0, 1]
    assert abs(face_verification.cosine_similarity(a, b)) < 1e-6


def test_compare_faces_missing_file_returns_error():
    result = face_verification.compare_faces("/nonexistent/doc.jpg", "/nonexistent/ref.jpg")
    assert result["status"] in ("error", "unavailable")
