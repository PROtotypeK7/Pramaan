"""
services/identity_graph.py
USP 2 - Cross-identity fraud detection using an in-memory NetworkX graph
rebuilt from MongoDB-persisted identities/relationships on each query.
MongoDB is the persistence layer; NetworkX is the analysis layer.
"""
import logging
from typing import Optional, List

import networkx as nx

from config import config
from models import identity as identity_model
from services.face_verification import cosine_similarity

logger = logging.getLogger("pramaan.identity_graph")


def build_graph() -> nx.Graph:
    """Rebuild the full identity graph from persisted records.
    For demonstration-scale datasets this is cheap; a production system
    would maintain the graph incrementally."""
    graph = nx.Graph()
    for ident in identity_model.list_identities():
        graph.add_node(ident["_id"], type="PERSON", **{
            k: v for k, v in ident.items() if k not in ("_id", "face_embedding")
        })
        if ident.get("document_number"):
            doc_node = f"DOC:{ident['document_number']}"
            graph.add_node(doc_node, type="DOCUMENT")
            graph.add_edge(ident["_id"], doc_node, relation="OWNS")
        if ident.get("name"):
            name_node = f"NAME:{ident['name'].upper()}"
            graph.add_node(name_node, type="NAME")
            graph.add_edge(ident["_id"], name_node, relation="HAS_NAME")
        if ident.get("dob"):
            dob_node = f"DOB:{ident['dob']}"
            graph.add_node(dob_node, type="DOB")
            graph.add_edge(ident["_id"], dob_node, relation="HAS_DOB")

    for rel in identity_model.list_all_relationships():
        if graph.has_node(rel["identity_a"]) and graph.has_node(rel["identity_b"]):
            graph.add_edge(rel["identity_a"], rel["identity_b"],
                            relation=rel["relation_type"], similarity=rel.get("similarity"))
    return graph


def register_identity(name: str, dob: Optional[str], nationality: Optional[str],
                       document_number: Optional[str], face_embedding: Optional[list],
                       case_id: Optional[str] = None) -> dict:
    return identity_model.create_identity(name, dob, nationality, document_number, face_embedding, case_id)


def find_potential_collisions(new_identity: dict) -> List[dict]:
    """Compare a newly registered identity's face embedding against all
    existing identities. High similarity + different core attributes is
    surfaced as a POTENTIAL_IDENTITY_COLLISION, never an automatic
    conclusion that the two records are the same person."""
    if not config.ENABLE_IDENTITY_GRAPH:
        return []

    embedding = new_identity.get("face_embedding")
    if not embedding:
        return []

    findings = []
    for other in identity_model.list_identities():
        if other["_id"] == new_identity["_id"] or not other.get("face_embedding"):
            continue

        similarity = cosine_similarity(embedding, other["face_embedding"])
        if similarity < config.IDENTITY_COLLISION_THRESHOLD:
            continue

        attributes_differ = (
            (new_identity.get("name") or "").strip().lower() != (other.get("name") or "").strip().lower()
            or (new_identity.get("dob") or "") != (other.get("dob") or "")
            or (new_identity.get("document_number") or "") != (other.get("document_number") or "")
        )
        if not attributes_differ:
            continue  # same attributes -> not a suspicious collision, just the same person's re-upload

        finding = {
            "type": "POTENTIAL_IDENTITY_COLLISION",
            "severity": "HIGH" if similarity >= 0.92 else "MEDIUM",
            "similarity": round(similarity, 4),
            "identity_a": new_identity["_id"],
            "identity_b": other["_id"],
            "explanation": "Highly similar face embeddings are associated with identity records "
                            "that have different name/DOB/document-number attributes.",
            "recommended_officer_action": "Manually compare both records and, if authorized, "
                                           "cross-check against an official identity database.",
        }
        findings.append(finding)
        identity_model.create_relationship(
            new_identity["_id"], other["_id"], "POTENTIAL_MATCH", similarity, finding["explanation"]
        )
    return findings


def get_identity_subgraph(identity_id: str) -> dict:
    graph = build_graph()
    if identity_id not in graph:
        return {"nodes": [], "edges": []}

    neighborhood = nx.ego_graph(graph, identity_id, radius=2)
    nodes = [{"id": n, **{k: v for k, v in data.items()}} for n, data in neighborhood.nodes(data=True)]
    edges = [{"source": u, "target": v, **data} for u, v, data in neighborhood.edges(data=True)]
    return {"nodes": nodes, "edges": edges}


def list_all_collisions() -> List[dict]:
    return identity_model.list_all_relationships()
