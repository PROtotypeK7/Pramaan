"""OCR abstraction: PaddleOCR preferred, EasyOCR fallback."""
import re, logging, os
from config import config
from services.document_preprocessing import load_image, resize_max_dimension
logger=logging.getLogger("pramaan.ocr")
_reader=None
_engine=None
_attempted=False

def _init():
    global _reader,_engine,_attempted
    if _attempted: return
    _attempted=True
    if config.OCR_ENGINE=="paddleocr":
        try:
            from paddleocr import PaddleOCR
            try:
                _reader=PaddleOCR(lang="en", use_doc_orientation_classify=False,
                                  use_doc_unwarping=False, use_textline_orientation=False)
            except TypeError:
                _reader=PaddleOCR(lang="en")
            _engine="paddleocr"; return
        except Exception as exc:
            logger.warning("PaddleOCR unavailable: %s",exc)
    try:
        import easyocr
        _reader=easyocr.Reader(["en"],gpu=False)
        _engine="easyocr"
    except Exception as exc:
        logger.warning("EasyOCR unavailable: %s",exc)

def is_available():
    _init(); return _reader is not None

def _paddle_results(image):
    # PaddleOCR 3.x returns a Result list with json attributes; older versions
    # expose nested arrays. Support both common forms.
    result=_reader.predict(image) if hasattr(_reader,"predict") else _reader.ocr(image)
    regions=[]; raw=[]
    items=result if isinstance(result,list) else [result]
    for res in items:
        data=None
        if hasattr(res,"json"):
            try:
                data=res.json
                if callable(data): data=data()
            except Exception: data=None
        if isinstance(data,dict) and "res" in data: data=data["res"]
        if isinstance(data,dict):
            texts=data.get("rec_texts") or data.get("texts") or []
            scores=data.get("rec_scores") or data.get("scores") or []
            polys=data.get("rec_polys") or data.get("dt_polys") or []
            for i,t in enumerate(texts):
                if not t: continue
                conf=float(scores[i]) if i<len(scores) else 0.0
                bbox=polys[i].tolist() if i<len(polys) and hasattr(polys[i],"tolist") else []
                raw.append(str(t)); regions.append({"text":str(t),"confidence":round(conf,4),"bbox":bbox})
            continue
        # Legacy OCR nested result
        if isinstance(res,list):
            for line in res:
                if not line or len(line)<2: continue
                bbox, pair=line[0],line[1]
                text,conf=pair[0],float(pair[1])
                raw.append(text); regions.append({"text":text,"confidence":round(conf,4),"bbox":bbox})
    return "\n".join(raw),regions

def run_ocr(file_path):
    image=load_image(file_path)
    if image is None: return {"status":"error","message":"Unable to load document image"}
    image=resize_max_dimension(image,2000)
    _init()
    if _reader is None: return {"status":"unavailable","message":"No OCR engine installed"}
    try:
        if _engine=="paddleocr":
            raw,regions=_paddle_results(image)
        else:
            results=_reader.readtext(image)
            regions=[{"text":t,"confidence":round(float(c),4),"bbox":bbox} for bbox,t,c in results]
            raw="\n".join(t for _,t,_ in results)
        return {"status":"completed","engine":_engine,"fields":extract_fields(raw,regions),
                "raw_text":raw,"regions":regions}
    except Exception as exc:
        logger.exception("OCR failed")
        return {"status":"error","message":str(exc)}

_PATTERNS={
"date":re.compile(r"\b(\d{2}[/.-]\d{2}[/.-]\d{2,4})\b"),
"expiry":re.compile(r"(?:EXP|EXPIRY|EXPIRES)[:\s]*([\d/.\-]{6,10})",re.I),
"issue":re.compile(r"(?:ISS|ISSUE[D]?)[:\s]*([\d/.\-]{6,10})",re.I),
"sex":re.compile(r"\b(?:SEX|GENDER)[:\s]*([MF])\b",re.I),
"nationality":re.compile(r"(?:NATIONALITY)[:\s]*([A-Z]{3,})",re.I),
}
def extract_fields(raw_text,regions=None):
    fields={}
    lines=[x.strip() for x in raw_text.splitlines() if x.strip()]
    upper=[x.upper() for x in lines]
    for i,line in enumerate(upper):
        if any(k in line for k in ("NAME","SURNAME","GIVEN NAME","GIVEN NAMES")):
            candidate=line
            for k in ("GIVEN NAMES","GIVEN NAME","SURNAME","NAME"):
                candidate=candidate.replace(k,"")
            candidate=candidate.strip(" :")
            if candidate: fields["name"]=candidate.title()
            elif i+1<len(lines): fields["name"]=lines[i+1].title()
            break
    m=_PATTERNS["date"].search(raw_text)
    if m: fields["date_of_birth"]=m.group(1)
    m=_PATTERNS["expiry"].search(raw_text)
    if m: fields["expiry_date"]=m.group(1)
    m=_PATTERNS["issue"].search(raw_text)
    if m: fields["issue_date"]=m.group(1)
    m=_PATTERNS["sex"].search(raw_text)
    if m: fields["sex"]=m.group(1).upper()
    m=_PATTERNS["nationality"].search(raw_text)
    if m: fields["nationality"]=m.group(1).upper()
    m=re.search(r"(?:No\.?|Number|PASSPORT(?:\s+NO)?)[:\s]*([A-Z0-9]{6,9})",raw_text,re.I)
    if m: fields["document_number"]=m.group(1).upper()
    return fields
