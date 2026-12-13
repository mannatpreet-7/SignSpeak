"""Write a small fixture so the browser model can be cross-checked against scikit-learn.

Usage (from the repo root):
    python ml/verify_fixture.py

It picks a handful of real training landmarks, records the feature vector and
the model's softmax output, and stores everything in ml/artifacts/fixture.json.
tests/asl-model.test.js then checks the JavaScript forward pass reproduces it.
"""
from __future__ import annotations

import json
from pathlib import Path

import numpy as np

import train as T

HERE = Path(__file__).resolve().parent
OUT = HERE / "artifacts" / "fixture.json"


def main() -> None:
    import joblib

    bundle = joblib.load(HERE.parent / "backend" / "models" / "asl_fingerspelling.joblib")
    clf, mean, std = bundle["clf"], bundle["mean"], bundle["std"]

    samples = []
    rng = np.random.default_rng(3)
    for name, (pts, labels) in (("asl-now", T.load_asl_now()), ("muhib", T.load_muhib())):
        if len(labels) == 0:
            continue
        for _ in range(6):
            i = int(rng.integers(0, len(labels)))
            landmark = pts[i]
            feature = T.to_feature(landmark, False)
            probs = clf.predict_proba(((feature - mean) / std)[None, :])[0]
            order = np.argsort(probs)[::-1]
            samples.append({
                "source": name,
                "label": str(labels[i]),
                "landmarks": [{"x": float(p[0]), "y": float(p[1]), "z": float(p[2])} for p in landmark],                "feature": [float(v) for v in feature],
                "expectedTop": [[str(clf.classes_[j]), float(probs[j])] for j in order[:4]],
            })

    OUT.write_text(json.dumps({"samples": samples}, indent=2), encoding="utf-8")
    print(f"Wrote {len(samples)} fixtures -> {OUT.relative_to(HERE)}")


if __name__ == "__main__":
    main()
