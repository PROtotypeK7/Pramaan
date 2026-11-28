"""tests/test_upload.py - upload validation helpers."""
from utils.file_utils import allowed_extension, generate_secure_filename


def test_allowed_extension():
    assert allowed_extension("passport.jpg")
    assert allowed_extension("id.PNG")
    assert not allowed_extension("malware.exe")
    assert not allowed_extension("noext")


def test_secure_filename_is_uuid_based():
    stored, ext = generate_secure_filename("My Passport Photo.JPG")
    assert stored != "My Passport Photo.JPG"
    assert stored.endswith(".jpg") or stored.endswith(".JPG".lower())
    assert ext == "jpg"


def test_upload_requires_auth(client):
    resp = client.post("/api/verification/upload", data={})
    assert resp.status_code == 401
