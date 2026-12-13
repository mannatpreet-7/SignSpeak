"""
SignSpeak — ASL fingerspelling model training.

Trains a small multi-layer perceptron on MediaPipe hand landmarks and exports
the learned weights to JSON so the exact same network can run in the browser
(see src/data/aslModel.js) with no server round-trip. A scikit-learn pickle is
also written for the optional FastAPI backend (backend/app.py).

Datasets (all publicly licensed; see ml/data/README.md):
  * muhib_keypoint.csv       - 36,401 rows, A-Z, x/y only        (MIT)
  * zyad_train.csv           -  2,479 rows, A-Z, x/y/z           (MIT)
  * asl-now/<LETTER>/*.json  -  2,124 rows, A-Z, x/y/z           (MIT)

The landmark normalisation here mirrors src/data/landmarkFeatures.js so that
features computed in the browser match what the model was trained on.
"""
from __future__ import annotations

import argparse
import csv
import json
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
DATA = HERE / "data"
ARTIFACTS = HERE / "artifacts"
BACKEND_MODELS = HERE.parent / "backend" / "models"
WEB_MODELS = HERE.parent / "public" / "models"

LETTERS = [chr(ord("A") + i) for i in range(26)]
EPS = 1e-9


# --------------------------------------------------------------------------- #
# Landmark normalisation (must match the JavaScript implementation)
# --------------------------------------------------------------------------- #
def normalise_landmarks(points: np.ndarray) -> np.ndarray:
    """Return landmarks translated to the wrist and scaled to unit palm size.

    `points` has shape (21, 3) in image-normalised coordinates. The wrist
    (index 0) becomes the origin and the median wrist-to-MCP distance becomes
    the unit of length, which makes the features invariant to hand position and
    distance from the camera.
    """
    pts = points.astype(np.float64).copy()
    wrist = pts[0]
    pts = pts - wrist
    palm = np.linalg.norm(pts[[5, 9, 13, 17]], axis=1)
    scale = float(np.median(palm))
    if not np.isfinite(scale) or scale < EPS:
        return np.zeros_like(pts)
    # Rotation-align: wrist -> middle-finger MCP onto the +y axis.
    axis = pts[9]
    angle = np.arctan2(axis[0], axis[1])
    c, s = np.cos(angle), np.sin(angle)
    rot = np.array([[c, -s, 0.0], [s, c, 0.0], [0.0, 0.0, 1.0]])
    pts = pts @ rot.T
    pts = pts / scale
    # Trim outlier magnitudes so a single bad frame cannot dominate training.
    pts = np.clip(pts, -4.0, 4.0)
    return pts


def to_feature(points: np.ndarray, use_z: bool) -> np.ndarray:
    norm = normalise_landmarks(points)
    flat = norm.reshape(-1)
    if use_z:
        return flat.astype(np.float32)
    return norm[:, :2].reshape(-1).astype(np.float32)


def letter_to_index(letter: str) -> int:
    letter = letter.strip().upper()
    if letter not in LETTERS:
        raise ValueError(f"unknown letter: {letter!r}")
    return LETTERS.index(letter)


# --------------------------------------------------------------------------- #
# Dataset loaders
# --------------------------------------------------------------------------- #
def load_muhib() -> tuple[np.ndarray, np.ndarray]:
    path = DATA / "muhib_keypoint.csv"
    if not path.exists():
        raise FileNotFoundError(path)
    samples: list[list[list[float]]] = []
    labels: list[str] = []
    with path.open(newline="", encoding="utf-8") as fh:
        for row in csv.reader(fh):
            if len(row) < 43:
                continue  # skip malformed rows
            try:
                vals = [float(v) for v in row[:43]]
            except ValueError:
                continue
            label = int(round(vals[0]))
            if not 0 <= label < 26:
                continue
            # 21 landmarks x (x, y); z is unknown for this source -> 0.
            pts = np.zeros((21, 3), dtype=np.float64)
            pts[:, 0] = vals[1::2]
            pts[:, 1] = vals[2::2]
            samples.append(pts)
            labels.append(LETTERS[label])
    return np.asarray(samples), np.asarray(labels)


def load_zyad() -> tuple[np.ndarray, np.ndarray]:
    path = DATA / "zyad_train.csv"
    if not path.exists():
        return np.empty((0, 21, 3)), np.empty((0,), dtype=object)
    samples: list[list[list[float]]] = []
    labels: list[str] = []
    with path.open(newline="", encoding="utf-8") as fh:
        reader = csv.DictReader(fh)
        for row in reader:
            label = (row.get("label") or "").strip().upper()
            if label not in LETTERS:
                continue
            try:
                pts = np.array(
                    [[float(row[f"x{i}"]), float(row[f"y{i}"]), float(row[f"z{i}"])] for i in range(21)],
                    dtype=np.float64,
                )
            except (KeyError, ValueError, TypeError):
                continue
            samples.append(pts)
            labels.append(label)
    return np.asarray(samples), np.asarray(labels)


def load_asl_now() -> tuple[np.ndarray, np.ndarray]:
    root = DATA / "asl-now"
    if not root.exists():
        return np.empty((0, 21, 3)), np.empty((0,), dtype=object)
    samples: list[list[list[float]]] = []
    labels: list[str] = []
    for letter in LETTERS:
        folder = root / letter
        if not folder.is_dir():
            continue
        for file in sorted(folder.glob("*.json")):
            try:
                points = json.loads(file.read_text(encoding="utf-8"))
                pts = np.array([[p["x"], p["y"], p.get("z", 0.0)] for p in points], dtype=np.float64)
            except (json.JSONDecodeError, KeyError, TypeError, ValueError):
                continue
            if pts.shape != (21, 3):
                continue
            samples.append(pts)
            labels.append(letter)
    return np.asarray(samples), np.asarray(labels)


# --------------------------------------------------------------------------- #
# Augmentation
# --------------------------------------------------------------------------- #
def mirror_features(features: np.ndarray) -> np.ndarray:
    """Reflect a batch of flattened landmarks across the vertical axis.

    A left hand performing a letter is (to a close approximation) the mirror of
    a right hand doing the same letter, so mirror augmentation makes the model
    usable regardless of which hand the signer prefers.
    """
    per = features.shape[1] // 21
    view = features.reshape(-1, 21, per).copy()
    view[:, :, 0] = -view[:, :, 0]
    return view.reshape(features.shape)


def augment(features: np.ndarray, labels: np.ndarray, factor: int, rng: np.random.Generator,
            vector_len: int) -> tuple[np.ndarray, np.ndarray]:
    if factor <= 0:
        return features, labels
    n, dim = features.shape
    per_landmark = dim // 21
    out_x = [features]
    out_y = [labels]
    for _ in range(factor):
        angles = rng.uniform(-0.28, 0.28, size=n)          # +/- 16 degrees
        scales = rng.uniform(0.9, 1.12, size=n)
        shift = rng.normal(0.0, 0.02, size=(n, 2))
        noise = rng.normal(0.0, 0.012, size=(n, dim))
        cos, sin = np.cos(angles), np.sin(angles)
        view = features.reshape(n, 21, per_landmark).copy()
        x = view[:, :, 0].copy()
        y = view[:, :, 1].copy()
        view[:, :, 0] = (x * cos[:, None] - y * sin[:, None]) * scales[:, None] + shift[:, None, 0]
        view[:, :, 1] = (x * sin[:, None] + y * cos[:, None]) * scales[:, None] + shift[:, None, 1]
        view = view.reshape(n, dim) + noise
        out_x.append(view.astype(np.float32))
        out_y.append(labels)
    return np.concatenate(out_x), np.concatenate(out_y)


# --------------------------------------------------------------------------- #
# Main
# --------------------------------------------------------------------------- #
def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--use-z", action="store_true", help="train on x/y/z (63 features)")
    parser.add_argument("--augment", type=int, default=4, help="augmentation multiplier")
    parser.add_argument("--mirror", action="store_true", help="add mirrored (opposite-hand) training copies")
    parser.add_argument("--seed", type=int, default=7)
    parser.add_argument("--hidden", type=str, default="256,128")
    parser.add_argument("--epochs", type=int, default=240)
    args = parser.parse_args()

    rng = np.random.default_rng(args.seed)
    ARTIFACTS.mkdir(parents=True, exist_ok=True)
    BACKEND_MODELS.mkdir(parents=True, exist_ok=True)
    WEB_MODELS.mkdir(parents=True, exist_ok=True)

    print("Loading datasets…")
    sources = {
        "muhib": load_muhib(),
        "zyad": load_zyad(),
        "asl-now": load_asl_now(),
    }
    source_name: list[str] = []
    raw_x: list[np.ndarray] = []
    raw_y: list[np.ndarray] = []
    for name, (pts, labels) in sources.items():
        print(f"  {name:8s}: {len(labels):6d} samples ({labels.size and len(set(labels.tolist()))} classes)")
        if len(labels):
            raw_x.append(pts)
            raw_y.append(labels)
            source_name.extend([name] * len(labels))
    if not raw_x:
        raise SystemExit("No datasets found. See ml/data/README.md.")

    all_pts = np.concatenate(raw_x)
    all_labels = np.concatenate(raw_y)

    print("Normalising + featurising…")
    features = np.stack([to_feature(p, args.use_z) for p in all_pts])
    dim = features.shape[1]
    print(f"  feature vector length: {dim}")

    from sklearn.model_selection import train_test_split
    from sklearn.neural_network import MLPClassifier
    from sklearn.metrics import accuracy_score, classification_report, confusion_matrix

    x_train, x_test, y_train, y_test, s_train, s_test = train_test_split(
        features, all_labels, np.asarray(source_name),
        test_size=0.2, random_state=args.seed, stratify=all_labels,
    )

    print(f"Augmenting training set (x{args.augment + 1})…")
    if args.mirror:
        x_train = np.concatenate([x_train, mirror_features(x_train)])
        y_train = np.concatenate([y_train, y_train])
        print(f"  added mirrored copies -> {len(x_train):,} base samples")
    x_train_aug, y_train_aug = augment(x_train, y_train, args.augment, rng, dim)

    # Standardise using training statistics (exported for the browser).
    mean = x_train_aug.mean(axis=0)
    std = x_train_aug.std(axis=0)
    std[std < 1e-6] = 1.0
    x_train_n = ((x_train_aug - mean) / std).astype(np.float32)
    x_test_n = ((x_test - mean) / std).astype(np.float32)

    hidden = tuple(int(h) for h in args.hidden.split(",") if h)
    print(f"Training MLP hidden={hidden} epochs={args.epochs} on {len(x_train_aug):,} samples…")
    clf = MLPClassifier(
        hidden_layer_sizes=hidden,
        activation="relu",
        solver="adam",
        alpha=1e-4,
        batch_size=256,
        learning_rate_init=8e-4,
        max_iter=args.epochs,
        early_stopping=True,
        n_iter_no_change=18,
        validation_fraction=0.12,
        random_state=args.seed,
        verbose=False,
    )
    clf.fit(x_train_n, y_train_aug)

    pred = clf.predict(x_test_n)
    acc = accuracy_score(y_test, pred)
    print(f"\nHeld-out accuracy: {acc * 100:.2f}%\n")
    print(classification_report(y_test, pred, labels=LETTERS, digits=3))
    print("Per-source accuracy on the held-out split:")
    for name in sorted(set(s_test.tolist())):
        mask = s_test == name
        print(f"  {name:8s}: {accuracy_score(y_test[mask], pred[mask]) * 100:6.2f}%  (n={int(mask.sum())})")

    # ------------------------------------------------------------------ #
    # Export
    # ------------------------------------------------------------------ #
    import base64

    def pack(array) -> str:
        return base64.b64encode(np.asarray(array, dtype="<f2").tobytes()).decode("ascii")

    layers = []
    for w, b in zip(clf.coefs_, clf.intercepts_):
        layers.append({
            "weightsShape": list(np.asarray(w).shape),
            "biasesShape": list(np.asarray(b).shape),
            "weights": pack(w),
            "biases": pack(b),
        })
    classes = list(clf.classes_)

    model_json = {
        "schemaVersion": 1,
        "name": "signspeak-asl-fingerspelling",
        "feature": "landmark-normalised-2d" if not args.use_z else "landmark-normalised-3d",
        "featureLength": dim,
        "useZ": args.use_z,
        "encoding": "base64-float16-little-endian",
        "classes": classes,
        "hidden": list(hidden),
        "mean": [round(float(v), 6) for v in mean],
        "std": [round(float(v), 6) for v in std],
        "layers": layers,
        "metrics": {
            "heldOutAccuracy": round(float(acc), 4),
            "testSize": int(len(y_test)),
            "trainedOn": sorted(set(source_name)),
            "mirrorAugmented": bool(args.mirror),
        },
    }
    web_path = WEB_MODELS / "asl-fingerspelling.json"
    web_path.write_text(json.dumps(model_json), encoding="utf-8")
    (ARTIFACTS / "metrics.json").write_text(json.dumps({
        "accuracy": float(acc),
        "classes": classes,
        "confusion_matrix": confusion_matrix(y_test, pred, labels=LETTERS).tolist(),
        "report": classification_report(y_test, pred, labels=LETTERS, output_dict=True),
    }, indent=2), encoding="utf-8")

    import joblib
    joblib.dump({"clf": clf, "mean": mean, "std": std, "classes": classes, "use_z": args.use_z},
                BACKEND_MODELS / "asl_fingerspelling.joblib")

    print(f"\nWrote browser model -> {web_path.relative_to(HERE.parent)}")
    print(f"Wrote metrics        -> {ARTIFACTS.relative_to(HERE)}/metrics.json")
    print(f"Wrote backend model  -> {(BACKEND_MODELS / 'asl_fingerspelling.joblib').relative_to(HERE.parent)}")


if __name__ == "__main__":
    main()
