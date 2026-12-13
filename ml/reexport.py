"""Re-export the browser model from the saved joblib bundle.

Useful when only the export format changes (for example switching the weight
encoding) and you do not want to retrain from scratch.

    python ml/reexport.py
"""
from __future__ import annotations

import base64
import json
from pathlib import Path

import joblib
import numpy as np

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
BUNDLE_PATH = ROOT / "backend" / "models" / "asl_fingerspelling.joblib"
WEB_MODEL = ROOT / "public" / "models" / "asl-fingerspelling.json"
METRICS = HERE / "artifacts" / "metrics.json"


def pack(array) -> str:
    return base64.b64encode(np.asarray(array, dtype="<f2").tobytes()).decode("ascii")


def main() -> None:
    bundle = joblib.load(BUNDLE_PATH)
    clf, mean, std = bundle["clf"], np.asarray(bundle["mean"]), np.asarray(bundle["std"])
    classes = list(bundle["classes"])
    use_z = bool(bundle["use_z"])
    hidden = list(clf.hidden_layer_sizes)

    metrics = {}
    if METRICS.exists():
        stored = json.loads(METRICS.read_text(encoding="utf-8"))
        metrics["heldOutAccuracy"] = round(float(stored.get("accuracy", 0)), 4)
    trained_on = ["asl-now", "muhib", "zyad"]
    if WEB_MODEL.exists():
        previous = json.loads(WEB_MODEL.read_text(encoding="utf-8")).get("metrics", {})
        trained_on = previous.get("trainedOn", trained_on)
        metrics.update({k: v for k, v in previous.items() if k not in {"heldOutAccuracy", "trainedOn"}})

    layers = []
    for w, b in zip(clf.coefs_, clf.intercepts_):
        layers.append({
            "weightsShape": list(np.asarray(w).shape),
            "biasesShape": list(np.asarray(b).shape),
            "weights": pack(w),
            "biases": pack(b),
        })

    model = {
        "schemaVersion": 1,
        "name": "signspeak-asl-fingerspelling",
        "feature": "landmark-normalised-3d" if use_z else "landmark-normalised-2d",
        "featureLength": int(len(mean)),
        "useZ": use_z,
        "encoding": "base64-float16-little-endian",
        "classes": classes,
        "hidden": hidden,
        "mean": [round(float(v), 6) for v in mean],
        "std": [round(float(v), 6) for v in std],
        "layers": layers,
        "metrics": {**metrics, "trainedOn": trained_on},
    }
    WEB_MODEL.parent.mkdir(parents=True, exist_ok=True)
    WEB_MODEL.write_text(json.dumps(model), encoding="utf-8")
    size = WEB_MODEL.stat().st_size
    print(f"Re-exported browser model ({size / 1024:.0f} KB, float16) -> {WEB_MODEL.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
