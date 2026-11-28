"""Hybrid pixel-level document forensics.

Combines deterministic forensic signals with the bundled ML classifier and an
optional SEED research detector. Results are evidence signals, never proof that
a document is fraudulent.
"""
import os, cv2, numpy as np, logging
from config import config
from services.document_preprocessing import load_image, resize_max_dimension
from services import ml_model_service, seed_adapter

logger=logging.getLogger("pramaan.forensics")

def error_level_analysis(image, quality=90):
    base=image
    ok, enc=cv2.imencode(".jpg",base,[cv2.IMWRITE_JPEG_QUALITY,quality])
    if not ok: return np.zeros(base.shape[:2],dtype=np.uint8)
    recom=cv2.imdecode(enc,cv2.IMREAD_COLOR)
    return cv2.cvtColor(cv2.absdiff(base,recom),cv2.COLOR_BGR2GRAY)

def local_variance_map(gray, ksize=15):
    g=gray.astype(np.float32)
    mean=cv2.blur(g,(ksize,ksize))
    sq=cv2.blur(g*g,(ksize,ksize))
    return np.maximum(sq-mean*mean,0)

def _severity(score):
    if score>=0.78: return "HIGH"
    if score>=0.52: return "MEDIUM"
    return "LOW"

def _regions_from_map(anomaly_map, min_area=900):
    norm=cv2.normalize(anomaly_map,None,0,255,cv2.NORM_MINMAX).astype(np.uint8)
    _,mask=cv2.threshold(norm,180,255,cv2.THRESH_BINARY)
    kernel=np.ones((7,7),np.uint8)
    mask=cv2.morphologyEx(mask,cv2.MORPH_OPEN,kernel)
    mask=cv2.dilate(mask,np.ones((9,9),np.uint8),iterations=1)
    contours,_=cv2.findContours(mask,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)
    h,w=norm.shape
    out=[]
    for c in contours:
        x,y,ww,hh=cv2.boundingRect(c)
        area=ww*hh
        if area<min_area or area>0.65*h*w: continue
        crop=norm[y:y+hh,x:x+ww]
        s=float(np.mean(crop)/255.0)
        indicators=[]
        if s>0.55: indicators.append("localized compression/noise inconsistency")
        if ww>20 and hh>20: indicators.append("local texture inconsistency")
        out.append({"region":{"x":int(x),"y":int(y),"width":int(ww),"height":int(hh)},
                    "severity":_severity(s),"anomaly_score":round(s,4),"indicators":indicators})
    return sorted(out,key=lambda r:r["anomaly_score"],reverse=True)[:8]

def analyze_forensics(file_path, case_id=None):
    if not config.ENABLE_FORENSICS:
        return {"status":"unavailable","message":"Forensic analysis disabled"}
    image=load_image(file_path)
    if image is None:
        return {"status":"error","message":"Unable to load document image"}
    image=resize_max_dimension(image,2000)
    gray=cv2.cvtColor(image,cv2.COLOR_BGR2GRAY)

    ela=error_level_analysis(image)
    variance=local_variance_map(gray)
    ela_n=cv2.normalize(ela.astype(np.float32),None,0,1,cv2.NORM_MINMAX)
    var_n=cv2.normalize(variance,None,0,1,cv2.NORM_MINMAX)
    edges=cv2.Canny(gray,80,180).astype(np.float32)/255.0
    anomaly_map=(0.50*ela_n + 0.40*var_n + 0.10*edges)

    regions=_regions_from_map(anomaly_map)
    ml=ml_model_service.predict(image)
    seed=seed_adapter.analyze(file_path)

    max_local=float(max([r["anomaly_score"] for r in regions],default=0.0))
    ml_prob=float(ml.get("tamper_probability",0.0)) if ml.get("status")=="completed" else 0.0
    combined=max(max_local, 0.65*ml_prob + 0.35*max_local)
    if ml.get("status")=="completed" and ml_prob>=0.65 and not regions:
        regions.append({"region":{"x":0,"y":0,"width":int(image.shape[1]),"height":int(image.shape[0])},
                         "severity":_severity(ml_prob),"anomaly_score":round(ml_prob,4),
                         "indicators":["ML forensic classifier flagged elevated manipulation probability"]})

    severity=_severity(combined)
    annotated=image.copy()
    for r in regions:
        b=r["region"]; x,y,w,h=b["x"],b["y"],b["width"],b["height"]
        cv2.rectangle(annotated,(x,y),(x+w,y+h),(0,80,255),3)
        cv2.putText(annotated,f"FORENSIC {r['severity']} {r['anomaly_score']:.2f}",
                    (x,max(20,y-8)),cv2.FONT_HERSHEY_SIMPLEX,0.55,(0,80,255),2)

    annotated_path=None
    if case_id:
        out_dir=os.path.join(config.UPLOAD_FOLDER,"forensics")
        os.makedirs(out_dir,exist_ok=True)
        annotated_path=os.path.join(out_dir,f"{case_id}_annotated.jpg")
        cv2.imwrite(annotated_path,annotated,[cv2.IMWRITE_JPEG_QUALITY,92])

    return {
        "status":"completed",
        "overall_severity":severity,
        "overall_anomaly_score":round(combined,4),
        "suspicious_regions":regions,
        "copy_move_indicators":[],
        "ml_model":ml,
        "seed_model":seed,
        "annotated_image_path":annotated_path,
        "signals":{
            "ela_mean":round(float(ela.mean()),4),
            "ela_p95":round(float(np.percentile(ela,95)),4),
            "local_variance_p95":round(float(np.percentile(variance,95)),4),
            "edge_density":round(float((edges>0).mean()),4)
        },
        "disclaimer":"Forensic anomalies indicate potential manipulation and require officer review; they are not proof of fraud."
    }
