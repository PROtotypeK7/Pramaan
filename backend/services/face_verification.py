"""Face verification with InsightFace first and face_recognition fallback."""
import logging
import numpy as np, cv2
from config import config
from services.document_preprocessing import load_image
logger=logging.getLogger("pramaan.face")
_engine=None
_engine_name=None
_attempted=False

def _get_engine():
    global _engine,_engine_name,_attempted
    if _attempted: return _engine,_engine_name
    _attempted=True
    if config.FACE_ENGINE=="insightface":
        try:
            from insightface.app import FaceAnalysis
            app=FaceAnalysis(name="buffalo_l")
            app.prepare(ctx_id=0, det_size=(640,640))
            _engine=app; _engine_name="insightface"; return _engine,_engine_name
        except Exception as exc:
            logger.warning("InsightFace unavailable: %s",exc)
    try:
        import face_recognition
        _engine=face_recognition; _engine_name="face_recognition"
    except Exception as exc:
        logger.warning("Fallback face_recognition unavailable: %s",exc)
    return _engine,_engine_name

def is_available():
    return config.ENABLE_FACE_VERIFICATION and _get_engine()[0] is not None

def _load_rgb(path):
    img=load_image(path)
    return None if img is None else cv2.cvtColor(img,cv2.COLOR_BGR2RGB)

def extract_embedding(file_path):
    engine,name=_get_engine()
    if engine is None:
        return {"status":"unavailable","message":"No face engine installed"}
    rgb=_load_rgb(file_path)
    if rgb is None: return {"status":"error","message":"Unable to load image"}
    try:
        if name=="insightface":
            faces=engine.get(rgb)
            if not faces: return {"status":"completed","face_detected":False,"message":"No face detected"}
            if len(faces)>1: return {"status":"completed","face_detected":True,"multiple_faces":True,"message":"Multiple faces detected"}
            emb=faces[0].embedding.astype(np.float32)
            norm=np.linalg.norm(emb)
            if norm>0: emb=emb/norm
            box=faces[0].bbox.astype(int).tolist()
            return {"status":"completed","face_detected":True,"embedding":emb.tolist(),"bbox":box,"engine":"insightface"}
        locs=engine.face_locations(rgb)
        if not locs: return {"status":"completed","face_detected":False,"message":"No face detected"}
        if len(locs)>1: return {"status":"completed","face_detected":True,"multiple_faces":True,"message":"Multiple faces detected"}
        enc=engine.face_encodings(rgb,known_face_locations=locs)
        return {"status":"completed","face_detected":True,"embedding":enc[0].tolist(),"engine":"face_recognition"} if enc else {"status":"completed","face_detected":True,"message":"Embedding extraction failed"}
    except Exception as exc:
        logger.exception("Face embedding failed")
        return {"status":"error","message":str(exc)}

def cosine_similarity(a,b):
    va,vb=np.asarray(a,dtype=np.float32),np.asarray(b,dtype=np.float32)
    d=float(np.linalg.norm(va)*np.linalg.norm(vb))
    return 0.0 if d<1e-9 else float(np.dot(va,vb)/d)

def compare_faces(document_image_path,reference_image_path):
    if not config.ENABLE_FACE_VERIFICATION:
        return {"status":"unavailable","message":"Face verification disabled"}
    a=extract_embedding(document_image_path)
    if a.get("status")!="completed" or not a.get("embedding"):
        return {"status":a.get("status","error"),"message":a.get("message","Document face unavailable"),
                "face_detected":a.get("face_detected",False)}
    b=extract_embedding(reference_image_path)
    if b.get("status")!="completed" or not b.get("embedding"):
        return {"status":b.get("status","error"),"message":b.get("message","Reference face unavailable"),
                "face_detected":b.get("face_detected",False)}
    sim=cosine_similarity(a["embedding"],b["embedding"])
    match=sim>=config.FACE_MATCH_THRESHOLD
    return {"status":"completed","face_detected":True,"match":bool(match),
            "similarity":round(sim,4),"threshold_used":config.FACE_MATCH_THRESHOLD,
            "engine":a.get("engine"),"disclaimer":"Biometric comparison is probabilistic and requires human review."}
