"""tests/test_auth.py - password hashing and JWT-backed auth endpoints."""
from utils.hashing import hash_password, verify_password


def test_password_hash_roundtrip():
    hashed = hash_password("Demo@12345")
    assert hashed != "Demo@12345"
    assert verify_password("Demo@12345", hashed)
    assert not verify_password("wrong-password", hashed)


def test_login_requires_fields(client):
    resp = client.post("/api/auth/login", json={})
    assert resp.status_code == 422
    body = resp.get_json()
    assert body["success"] is False


def test_login_invalid_credentials(client):
    resp = client.post("/api/auth/login", json={"officer_id": "NOPE", "password": "wrong"})
    assert resp.status_code == 401
