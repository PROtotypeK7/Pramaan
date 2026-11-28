"""Train the small bundled PRAMAAN forensic classifier on synthetic documents.

This creates only synthetic images locally; no real identity documents are used.
The model is intended for a hackathon demo baseline and must not be presented as
a validated forensic detector.
"""
import os, sys, tempfile, random
import cv2, numpy as np, joblib
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from services.ml_model_service import extract_features
from config import config

def make_doc(seed, tampered=False):
    rng=np.random.default_rng(seed)
    img=np.full((640,960,3),235,dtype=np.uint8)
    cv2.rectangle(img,(18,18),(942,622),(30,40,55),3)
    cv2.rectangle(img,(45,45),(915,595),(250,250,248),-1)
    for i in range(7):
        y=105+i*58
        cv2.putText(img, ["NAME: TEST PERSON","DOB: 12/04/2002","NATIONALITY: IND",
                          "DOCUMENT NO: X1234567","ISSUE: 12/04/2022","EXP: 12/04/2032",
                          "TYPE: PASSPORT"][i],(80,y),cv2.FONT_HERSHEY_SIMPLEX,0.85,(25,30,35),2,cv2.LINE_AA)
    cv2.rectangle(img,(700,75),(875,285),(190,195,200),-1)
    cv2.circle(img,(787,160),60,(130,145,160),-1)
    cv2.rectangle(img,(75,500),(880,565),(225,228,230),-1)
    cv2.putText(img,"P<UTO TESTPERSON<<DEMO<<<<<<<<<<<<<<<<<<<",(85,545),
                cv2.FONT_HERSHEY_SIMPLEX,0.55,(20,20,20),1,cv2.LINE_AA)

    if tampered:
        x=int(rng.integers(90,620)); y=int(rng.integers(180,480))
        w=int(rng.integers(80,250)); h=int(rng.integers(35,120))
        patch=img[y:y+h,x:x+w].copy()
        mode=int(rng.integers(0,4))
        if mode==0:
            noise=rng.normal(0,65,patch.shape).astype(np.int16)
            patch=np.clip(patch.astype(np.int16)+noise,0,255).astype(np.uint8)
        elif mode==1:
            cv2.putText(patch,"EDITED",(5,max(25,h//2)),cv2.FONT_HERSHEY_SIMPLEX,0.9,(0,0,0),3,cv2.LINE_AA)
            patch=cv2.detailEnhance(patch,sigma_s=10,sigma_r=0.15)
        elif mode==2:
            patch=cv2.GaussianBlur(patch,(15,15),0)
            patch=np.clip(patch.astype(np.int16)+rng.normal(0,45,patch.shape),0,255).astype(np.uint8)
        else:
            ok,enc=cv2.imencode(".jpg",patch,[cv2.IMWRITE_JPEG_QUALITY,8])
            patch=cv2.imdecode(enc,cv2.IMREAD_COLOR) if ok else patch
        # Add a hard local boundary, representative of a pasted/replaced block.
        cv2.rectangle(img,(x,y),(x+w,y+h),(15,15,15),1)
        img[y:y+h,x:x+w]=patch
    q=int(rng.integers(82,99))
    ok,enc=cv2.imencode(".jpg",img,[cv2.IMWRITE_JPEG_QUALITY,q])
    return cv2.imdecode(enc,cv2.IMREAD_COLOR) if ok else img

def main():
    X=[]; y=[]
    for i in range(180):
        X.append(extract_features(make_doc(i,False))); y.append(0)
        X.append(extract_features(make_doc(10000+i,True))); y.append(1)
    X=np.asarray(X); y=np.asarray(y)
    Xtr,Xte,ytr,yte=train_test_split(X,y,test_size=.2,random_state=42,stratify=y)
    model=RandomForestClassifier(n_estimators=100,max_depth=10,min_samples_leaf=2,
                                 random_state=42,class_weight="balanced")
    model.fit(Xtr,ytr)
    pred=model.predict(Xte)
    print(classification_report(yte,pred,target_names=["clean","tampered"]))
    os.makedirs(os.path.dirname(config.FORENSIC_MODEL_PATH),exist_ok=True)
    joblib.dump(model,config.FORENSIC_MODEL_PATH,compress=3)
    print("Saved:",config.FORENSIC_MODEL_PATH)

if __name__=="__main__":
    main()
