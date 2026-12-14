# SignSpeak 🤟

**Speak with your hands.** SignSpeak is a browser-based assistive communication tool that
recognises the **ASL manual alphabet** with an on-device neural network, turns letters into
words you can speak aloud, and describes every recognised handshape in plain language.

It is honest about what it is: a **fingerspelling and phrase-sign** tool that runs locally,
not a full sign-language translator or a substitute for an interpreter.

**Live demo:** https://mannatpreet-7.github.io/SignSpeak/ (camera requires HTTPS — Pages
provides it).

---

## Highlights

- **Trained ASL fingerspelling model** — a small MLP (42 → 384 → 256 → 26) trained on
  ~40,000 public MediaPipe landmark frames, scoring **~95.6% on a stratified hold-out**.
- **Immersive 3D environment** - one lazy, site-wide Three.js / React Three Fiber scene layers a
  receding grid, volumetric light, drifting particles and an animated hand-landmark constellation
  behind every page. The camera drifts with scroll and pointer, and the atmosphere re-tints per
  route. It is code-split, pauses when the tab is hidden, and is skipped for reduced-motion users
  or devices without WebGL.
- **Continuous sentence decoding** — sign a whole sentence: letters and whole-hand signs
  stream into a live sentence, short pauses split words and longer pauses end sentences, a
  dictionary corrects likely fingerspelling slips (e.g. `HELO` → `HELLO`), and the finished
  sentence is displayed and **spoken aloud**.
- **Runs entirely in your browser** — the network is exported to
  `public/models/asl-fingerspelling.json` (~320 KB, float16) and executed in JavaScript.
  No server, no WASM runtime, no camera frames leaving your device.
- **Descriptive results** — every recognised letter or sign shows its confidence, runner-up
  guesses, and a plain-language description of the handshape.
- **Gesture vocabulary** — 12 whole-hand signs (Hello, Yes, No, Okay, Call me, I love you,
  Rock on, Three, Peace, Point, Fist, Four) matched from finger-extension patterns.
- **Spell, speak, practise** — a word/sentence builder, letter-by-letter speech, and a
  random-letter practice challenge.
- **Optional FastAPI backend** — the same trained model served over HTTP for other clients.
- **No paid APIs.** Only React, Vite, React Router, Three.js, React Three Fiber, Motion, local MediaPipe assets and Web Speech.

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

In **Sentences** mode the confirmed tokens are segmented over time: a ~0.65 s hand pause ends
a word and a ~2 s pause ends the sentence, which is then de-duplicated, dictionary-corrected,
displayed and spoken (`src/data/sentenceDecoder.js`, `src/hooks/useSignSentence.js`).

## The trained model

| | |
| --- | --- |
| Task | Static ASL manual alphabet (26 classes) |
| Input | 21 MediaPipe hand landmarks → 42 normalised features |
| Architecture | MLP, 384 + 256 ReLU hidden units, softmax |
| Training data | ~40,900 frames from three MIT-licensed datasets |
| Held-out accuracy | ≈95.6% (see `ml/artifacts/metrics.json`) |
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
  data/signLibrary.js     Whole-hand gesture vocabulary + pattern matcher
  data/wordSigns.js       Finger-extension gesture classifier
  data/sentenceDecoder.js Dictionary correction + sentence formatting
  hooks/useHandTracking.js MediaPipe + ML/gesture classification + segmentation
  hooks/useSignSentence.js Continuous sentence decoding state
  pages/Recognition.jsx   Sentences / Finger-spelling / Common signs modes
  components/SignResultCard.jsx     Descriptive result card
  components/SentenceDecoderPanel.jsx Live decoded sentence + controls
  components/TextBuilder.jsx        Word and sentence builder
  components/three/        Procedural 3D hand + site-wide spatial scene (Three.js / R3F)
  components/SpatialBackground.jsx Lazy, reduced-motion-aware 3D backdrop for every page
  components/HandStage.jsx  Lazy 3D stage with reduced-motion / no-WebGL fallback
  components/GestureLab.jsx Gesture → text → speech demonstration
  styles/immersive.css     Spatial theme layer (Motion transitions, dark refinements)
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
- Continuous sentences rely on **pauses** to separate words and sentences; there is no
  inter-letter motion segmentation, so signing must be deliberate.
- Dictionary correction is a heuristic over a small word list; it can leave a rare but
  correct spelling unchanged, or (rarely) suggest the wrong word.
- It is **ASL fingerspelling** plus a small set of whole-hand signs — not a
  complete Indian Sign Language or ASL translator.
- Accuracy depends on lighting, framing, camera quality and hand visibility. Reported
  accuracy is on a held-out split of the training datasets, not a device-wide benchmark.
- Not independently accessibility-certified and not a substitute for a human interpreter.

## Deployment

The app is a static Vite build and deploys to **GitHub Pages** automatically via
`.github/workflows/deploy-pages.yml` on every push to `main` (it installs, tests, builds,
and publishes `dist`). Project Pages serve from `/<repo>/`, so the workflow builds with
`BASE_PATH=/SignSpeak/`; MediaPipe and model URLs resolve against `import.meta.env.BASE_URL`.

To enable it once: **Settings → Pages → Build and deployment → Source: GitHub Actions**
(the workflow also attempts to enable Pages itself). Any other static host (Vercel, Netlify,
Cloudflare Pages) works too — build with `npm run build` and publish `dist/`, using
`BASE_PATH=/` for a root-domain site.

## License

Project code is released under the [MIT License](LICENSE). MediaPipe assets under
`public/mediapipe/` retain their own notices (`public/mediapipe/NOTICE.txt`). Training
datasets keep their own licenses — see `ml/data/README.md`.
