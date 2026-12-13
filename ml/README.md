# SignSpeak ML — ASL fingerspelling model

This folder turns public MediaPipe hand-landmark datasets into the classifier
that powers on-device fingerspelling in the web app.

```
ml/
  train.py            # feature extraction, augmentation, training, export
  verify_fixture.py   # writes fixtures that prove JS ≡ scikit-learn
  requirements.txt
  data/               # datasets (not committed — see data/README.md)
  artifacts/          # metrics.json, confusion matrix, parity fixtures
```

## Pipeline

1. **Load** three public datasets (see `data/README.md`) into `(N, 21, 3)`
   landmark arrays.
2. **Normalise** each hand so the shape is invariant to position, distance from
   the camera, and in-plane rotation:
   - translate the wrist (landmark 0) to the origin,
   - divide by the median wrist→MCP distance (palm size),
   - rotate so the wrist→middle-finger-MCP vector points up.
   This is implemented identically in `src/data/aslLandmarks.js`.
3. **Augment** — mirror (opposite hand), small in-plane rotation, scale jitter,
   translation and Gaussian noise.
4. **Train** a scikit-learn `MLPClassifier` (42 → 256 → 128 → 26, ReLU,
   Adam, early stopping).
5. **Evaluate** on a stratified 20% hold-out and print a per-letter report.
6. **Export** the weights as base64 float32 for the browser and as a joblib
   bundle for the optional backend.

## Train

```bash
pip install -r ml/requirements.txt
python ml/train.py --mirror --augment 4 --epochs 240
```

Outputs:

- `public/models/asl-fingerspelling.json` — browser model (~250 KB)
- `backend/models/asl_fingerspelling.joblib` — backend model
- `ml/artifacts/metrics.json` — accuracy, report, confusion matrix

Useful flags: `--mirror` (opposite-hand robustness), `--augment N`,
`--hidden 384,256`, `--epochs N`, `--use-z` (train on x/y/z instead of x/y).

## Verify browser parity

```bash
python ml/verify_fixture.py      # writes ml/artifacts/fixture.json
npm test                         # runs tests/asl-model.test.js
```

The test asserts the JavaScript forward pass reproduces scikit-learn's softmax
to within 3e-3 and that the landmark normalisation is invariant to translation,
scale and rotation.

## Model card

- **Task:** static ASL manual-alphabet fingerspelling (26 classes).
- **Input:** 21 MediaPipe hand landmarks → 42 normalised features (x, y).
- **Architecture:** fully-connected MLP, 256 + 128 ReLU hidden units, softmax.
- **Training data:** ~40,900 frames from three datasets (see `data/README.md`),
  mirrored and augmented on the fly.
- **Held-out accuracy:** see `ml/artifacts/metrics.json` (≈95%).
- **Known confusions:** letters that differ mainly in hand **depth** (M / N / S / T)
  are harder for an x/y model — add `--use-z` with z-bearing data to improve them.
- **J and Z** are motion letters; the model classifies a held *static* frame and
  cannot verify the motion. They are labelled "Motion" in the UI.
- **Not** a full sign-language translator. It recognises handshapes, not
  grammar, facial expression, or two-handed signs.
