# SignSpeak backend (optional)

The web app does **not** need a server: the ASL fingerspelling network runs in
the browser from `public/models/asl-fingerspelling.json`. This FastAPI service
exposes the same trained model over HTTP so other clients (a mobile app, a
script, a kiosk, or a server-side comparison) can use it.

The model bundle is produced by `python ml/train.py` and written to
`backend/models/asl_fingerspelling.joblib`.

## Run

```bash
pip install -r backend/requirements.txt
uvicorn backend.app:app --reload --port 8000
```

## Endpoints

| Method | Path          | Purpose                                   |
| ------ | ------------- | ----------------------------------------- |
| GET    | `/health`     | Liveness + loaded class/feature metadata  |
| GET    | `/model-card` | Metadata of the exported browser model    |
| POST   | `/predict`    | 21 hand landmarks → letter + confidence   |

### `POST /predict`

```json
{
  "landmarks": [{ "x": 0.51, "y": 0.62, "z": 0.0 }, "… 21 points …"],
  "top_k": 4
}
```

Response:

```json
{
  "letter": "A",
  "confidence": 0.97,
  "top": [
    { "letter": "A", "confidence": 0.97 },
    { "letter": "S", "confidence": 0.02 }
  ]
}
```

Landmark order matches MediaPipe Hands (0 = wrist … 20 = pinky tip). Only the
x and y coordinates are used by the current model; z is accepted and ignored.
