"""tests/test_identity_graph.py - collision detection logic."""
from services.identity_graph import find_potential_collisions


def test_no_collision_without_embedding():
    identity = {"_id": "id1", "name": "Test Person", "face_embedding": None}
    assert find_potential_collisions(identity) == []
