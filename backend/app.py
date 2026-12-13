"""
SignSpeak optional backend.

The web app recognises letters entirely in the browser and does NOT need this
service. This small FastAPI app exists so the same trained model can be used
from other clients (mobile apps, scripts, a kiosk) or to compare server-side
inference with the in-browser network.

Run it:

    pip install -r backend/requirements.txt
    uvicorn backend.app:app --reload --port 8000

Then:

    curl http://localhost:8000/health
    curl -X POST http://localhost:8000/predict \
         -H "Content-Type: application/json" \
         -d '{"landmarks": [{"x":0.5,"y":0.6,"z":0.0}, ... 21 points ...]}'
"""
from __future__ import annotations

import json
from pathlib import Path

import numpy as np
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

MODEL_PATH = Path(__file__).resolve().parent / "models" / "asl_fingerspelling.joblib"
LANDMARK_COUNT = 21
EPS = 1e-9

app = FastAPI(
    title="SignSpeak ASL API",
    version="1.0.0",
    description="Server-side ASL fingerspelling inference. Optional — the web app runs this model locally.",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

_bundle = None


def get_bundle():
    global _bundle
    if _bundle is None:
        if not MODEL_PATH.exists():
            raise RuntimeError(
                f"Model not found at {MODEL_PATH}. Run `python ml/train.py --mirror` first."
            )
        import joblib

        _bundle = joblib.load(MODEL_PATH)
    return _bundle


class Point(BaseModel):
    x: float
    y: float
    z: float = 0.0


class PredictRequest(BaseModel):
    landmarks: list[Point] = Field(..., description="Exactly 21 MediaPipe hand landmarks.")
    top_k: int = Field(4, ge=1, le=26)


class Prediction(BaseModel):
    letter: str
    confidence: float


class PredictResponse(BaseModel):
    letter: str
    confidence: float
    top: list[Prediction]


def normalise(landmarks: list[Point]) -> np.ndarray:
    pts = np.array([[p.x, p.y, p.z] for p in landmarks], dtype=np.float64)
    if pts.shape != (LANDMARK_COUNT, 3):
        raise HTTPException(status_code=422, detail="Expected exactly 21 landmarks with x/y/z.")
    if not np.all(np.isfinite(pts)):
        raise HTTPException(status_code=422, detail="Landmarks must be finite numbers.")
    wrist = pts[0]
    pts = pts - wrist
    palm = float(np.median(np.linalg.norm(pts[[5, 9, 13, 17]], axis=1)))
    if not np.isfinite(palm) or palm < EPS:
        raise HTTPException(status_code=422, detail="Landmarks collapsed to a single point.")
    angle = float(np.arctan2(pts[9][0], pts[9][1]))
    c, s = np.cos(angle), np.sin(angle)
    rot = np.array([[c, -s, 0.0], [s, c, 0.0], [0.0, 0.0, 1.0]])
    pts = (pts @ rot.T) / palm
    pts = np.clip(pts, -4.0, 4.0)
    return pts.reshape(-1).astype(np.float32)


@app.get("/health")
def health() -> dict:
    bundle = get_bundle()
    return {
        "status": "ok",
        "classes": len(bundle["classes"]),
        "useZ": bool(bundle["use_z"]),
        "featureLength": int(len(bundle["mean"])),
    }


@app.post("/predict", response_model=PredictResponse)
def predict(request: PredictRequest) -> PredictResponse:
    bundle = get_bundle()
    clf, mean, std, classes = bundle["clf"], bundle["mean"], bundle["std"], bundle["classes"]
    feature = normalise(request.landmarks)
    standardised = ((feature - mean) / std)[None, :]
    probabilities = clf.predict_proba(standardised)[0]
    order = np.argsort(probabilities)[::-1][: request.top_k]
    top = [Prediction(letter=str(classes[i]), confidence=float(probabilities[i])) for i in order]
    return PredictResponse(letter=top[0].letter, confidence=top[0].confidence, top=top)


@app.get("/model-card")
def model_card() -> dict:
    """Expose the exported browser model metadata (npz-free, pure JSON)."""
    web_model = Path(__file__).resolve().parent.parent / "public" / "models" / "asl-fingerspelling.json"
    if not web_model.exists():
        raise HTTPException(status_code=404, detail="Browser model not exported yet.")
    raw = json.loads(web_model.read_text(encoding="utf-8"))
    raw.pop("layers", None)  # tensors are large; the card is metadata only
    return raw


if __name__ == "__main__":  # pragma: no cover
    import uvicorn

    uvicorn.run("backend.app:app", host="127.0.0.1", port=8000, reload=False)
