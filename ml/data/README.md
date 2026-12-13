# Datasets

These training files are **not committed** (they are re-downloadable). Fetch
them with:

```bash
cd ml/data

# 1. ASL fingerspelling landmarks, 26 classes, x/y/z  (MIT)
git clone --depth 1 https://huggingface.co/datasets/sid220/asl-now-fingerspelling.git asl-now

# 2. A-Z keypoint CSV, 26 classes, x/y  (MIT)
curl -L -o muhib_keypoint.csv \
  https://raw.githubusercontent.com/Muhib-Mehdi/ASL-Recognition-System/main/model/keypoint_classifier/keypoint.csv

# 3. A-Z landmarks, 26 classes, x/y/z  (MIT)
curl -L -o zyad_train.csv \
  https://raw.githubusercontent.com/ZyadWKhedr/Sign-language-cv/main/asl_landmarks_train.csv
```

## Provenance &licence

| File                     | Rows  | Classes | Coords | Source / licence |
| ------------------------ | ----- | ------- | ------ | ---------------- |
| `muhib_keypoint.csv`     | 36.4k | A–Z     | x, y   | [Muhib-Mehdi/ASL-Recognition-System](https://github.com/Muhib-Mehdi/ASL-Recognition-System) — MIT |
| `zyad_train.csv`         | 2.4k  | A–Z     | x, y, z| [ZyadWKhedr/Sign-language-cv](https://github.com/ZyadWKhedr/Sign-language-cv) — MIT |
| `asl-now/<LETTER>/*.json`| 2.1k  | A–Z     | x, y, z| [sid220/asl-now-fingerspelling](https://huggingface.co/datasets/sid220/asl-now-fingerspelling) — MIT |

The `git clone` and CSV URLs above are the canonical sources; re-check each
repository's `LICENSE` before redistribution.

## Generating a synthetic dataset (offline, no download)

If a dataset is unavailable, `ml/train.py` will skip it as long as at least one
is present. To retrain with just one source, delete the others or point the
loaders at your own files.
