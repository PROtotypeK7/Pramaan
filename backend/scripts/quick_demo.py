"""Run the local bundled forensic ML + pixel analysis without MongoDB."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from scripts.seed_demo_data import _make_synthetic_document
from services.pixel_forensics import analyze_forensics

def main():
    out=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),"uploads","demo")
    os.makedirs(out,exist_ok=True)
    clean=os.path.join(out,"judge_clean.jpg")
    tampered=os.path.join(out,"judge_tampered.jpg")
    _make_synthetic_document(clean,["NAME: DEMO PERSON","DOB: 12/04/2002","NATIONALITY: IND","No: X1234567","EXP: 12/04/2032"],False)
    _make_synthetic_document(tampered,["NAME: DEMO PERSON","DOB: 12/04/2002","NATIONALITY: IND","No: X1234567","EXP: 12/04/2032"],True)
    for label,path in [("CLEAN",clean),("TAMPERED",tampered)]:
        r=analyze_forensics(path,label.lower())
        print("\n",label)
        print("ML:",r["ml_model"])
        print("Severity:",r["overall_severity"],"Score:",r["overall_anomaly_score"])
        print("Regions:",r["suspicious_regions"])
        print("Annotated:",r["annotated_image_path"])

if __name__=="__main__":
    main()
