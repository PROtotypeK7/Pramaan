"""Document image loading/preprocessing utilities, including PDF first-page rendering."""
import os
import cv2
import numpy as np

def load_image(file_path):
    ext = os.path.splitext(file_path)[1].lower()
    try:
        if ext == ".pdf":
            import fitz
            doc = fitz.open(file_path)
            if len(doc) == 0:
                return None
            pix = doc[0].get_pixmap(matrix=fitz.Matrix(2,2), alpha=False)
            arr = np.frombuffer(pix.samples, dtype=np.uint8).reshape(pix.height, pix.width, pix.n)
            if pix.n == 4:
                arr = cv2.cvtColor(arr, cv2.COLOR_RGBA2BGR)
            else:
                arr = cv2.cvtColor(arr, cv2.COLOR_RGB2BGR)
            doc.close()
            return arr
        return cv2.imread(file_path, cv2.IMREAD_COLOR)
    except Exception:
        return None

def resize_max_dimension(image, max_dim=2000):
    h,w = image.shape[:2]
    scale = min(1.0, max_dim / max(h,w))
    if scale == 1.0:
        return image
    return cv2.resize(image, (int(w*scale), int(h*scale)), interpolation=cv2.INTER_AREA)

def normalize_document(image):
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8,8))
    return clahe.apply(gray)
