# SignSpeak 🤟

**Speak with your hands.** SignSpeak is a browser-based assistive communication tool that
recognises the **ASL manual alphabet** with an on-device neural network, turns letters into
words you can speak aloud, and describes every recognised handshape in plain language.

It is honest about what it is: a **fingerspelling and phrase-sign** tool that runs locally,
not a full sign-language translator or a substitute for an interpreter.

---

## Highlights

- **Trained ASL fingerspelling model** — a small MLP (42 → 256 → 128 → 26) trained on
  ~40,000 public MediaPipe landmark frames, scoring **~95% on a stratified hold-out**.
- **Runs entirely in your browser** — the network is exported to
  `public/models/asl-fingerspelling.json` (~250 KB) and executed in JavaScript. No server,
  no WASM runtime, no camera frames leaving your device.
- **Descriptive results** — every recognised letter shows its confidence, runner-up guesses,
  and a plain-language description of the handshape.
- **Spell and speak** — letters build a word; Space commits it to a message; the browser
  speech synthesizer reads letters, words and messages aloud.
- **Whole-hand phrase signs** — switch vocabulary to geometric signs such as Hello, Yes,
  Peace, Point and Help.
- **Practice mode** — a random-letter challenge plus a full alphabet reference.
- **Optional FastAPI backend** — the same trained model served over HTTP for other clients.
- **No paid APIs.** Only React, Vite, React Router, local MediaPipe assets and Web Speech.

## Quickstart

```bash
npm ci
npm run dev      # open the printed localhost URL
```

Camera and microphone require a secure context (localhost or HTTPS). Camera access starts
only when you press **Start Camera**.

```bash
npm test         # Node tests: geometry rules, ML parity, matcher, recordings, smoothing
npm run build    # production build in dist/
npm run preview  # serve the build
```

## How recognition works

```
webcam ─▶ MediaPipe Hands ─▶ 21 landmarks ─▶ normalise ─┬─▶ MLP model  ─▶ A–Z letter
                                                        └─▶ geometry   ─▶ whole-hand sign
                                                                              │
                        stable across frames? ── yes ─▶ commit letter/word/phrase ─▶ speak or share
```

Landmarks are made invariant to position, distance and in-plane rotation before scoring
(`src/data/aslLandmarks.js`, mirrored in `ml/train.py`). A temporal gate confirms a shape
before it is committed, so a recognised letter is not repeated while you hold it.

## The trained model

| | |
| --- | --- |
| Task | Static ASL manual alphabet (26 classes) |
| Input | 21 MediaPipe hand landmarks → 42 normalised features |
| Architecture | MLP, 256 + 128 ReLU hidden units, softmax |
| Training data | ~40,900 frames from three MIT-licensed datasets |
| Held-out accuracy | ≈95% (see `ml/artifacts/metrics.json`) |
| Inference | In-browser (`src/data/aslModel.js`); optional `/predict` API |

Train and export it yourself:

```bash
pip install -r ml/requirements.txt
python ml/train.py --mirror --augment 4 --epochs 240
python ml/verify_fixture.py
npm test
```

See [`ml/README.md`](ml/README.md) for the full pipeline and model card, and
[`ml/data/README.md`](ml/data/README.md) for dataset provenance.

## Optional backend

The web app does not need a server. To use the same model from other clients:

```bash
pip install -r backend/requirements.txt
uvicorn backend.app:app --port 8000
```

`GET /health`, `GET /model-card`, `POST /predict`. See [`backend/README.md`](backend/README.md).

## Project layout

```
src/
  data/aslModel.js        In-browser MLP inference from the exported weights
  data/aslLandmarks.js    Landmark normalisation (matches ml/train.py)
  data/aslAlphabet.js     Descriptions of the 26 ASL letter handshapes
  hooks/useHandTracking.js MediaPipe + ML/geometry classification + stability gate
  pages/Recognition.jsx   Live recognition: spell, speak, practise
  components/SignResultCard.jsx  Descriptive result card
  components/TextBuilder.jsx     Word and sentence builder
ml/                       Training pipeline, model card, metrics, parity fixtures
backend/                  Optional FastAPI service
public/mediapipe/         Local MediaPipe Hands assets
public/models/            Exported browser model
tests/                    Node tests (run with `npm test`)
```

## Privacy

Camera frames and hand landmarks are processed in the browser and are **not** uploaded to a
SignSpeak server. The app does not save camera footage. Conversation messages last for the
current session. Optional browser **speech recognition** may send audio to the browser
provider (the UI requires explicit acknowledgement before enabling the microphone); text
sent to **speech synthesis** may also be provider-backed depending on the voice. SignSpeak
does not store raw audio.

## Limitations (please read)

- Recognises **static handshapes**, not grammar, facial expression or motion. **J and Z**
  are motion letters and are labelled as such.
- Letters that differ mainly in hand **depth** (M / N / S / T) are the hardest for the
  current x/y-only model.
- It is **ASL fingerspelling** plus a small set of illustrative phrase signs — not a
  complete Indian Sign Language or ASL translator.
- Accuracy depends on lighting, framing, camera quality and hand visibility. Reported
  accuracy is on a held-out split of the training datasets, not a device-wide benchmark.
- Not independently accessibility-certified and not a substitute for a human interpreter.

## License

Project code is released under the [MIT License](LICENSE). MediaPipe assets under
`public/mediapipe/` retain their own notices (`public/mediapipe/NOTICE.txt`). Training
datasets keep their own licenses — see `ml/data/README.md`.
