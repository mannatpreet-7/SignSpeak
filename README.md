# SignSpeak

**Speak with your hands. Communicate without barriers.**

SignSpeak is a browser-based assistive communication prototype. It connects a small set of fixed hand-pose rules, typed and browser-dictated messages, and browser speech output. It is **not** a complete Indian Sign Language (ISL) recognizer or a trained neural classifier.

## What works

- **Live Recognition (`/#/recognition`)** — requests camera permission, runs local MediaPipe Hands, draws 21 landmarks, and applies hand-written joint-angle rules for five generic static poses: open palm → “Hello”, thumbs up → “Yes”, closed fist → “I need help”, peace pose → “Peace”, and index point → “I need this”. Stable matches can be added to the session conversation and optionally spoken.
- **Conversation (`/#/conversation`)** — session-scoped messages from typing, browser speech recognition, or accepted pose phrases; timestamps; message speech playback; clear control. Typed input works even if microphone recognition is unsupported.
- **Emergency (`/#/emergency`)** — six prepared messages with selectable phrase, browser speech, copy, and system sharing. It does not call or notify emergency services.
- **Speech (`/#/speech`)** — text-to-speech through `speechSynthesis`, where provided by the browser/operating system, with voice, pitch, rate, volume, presets, and an in-memory history.
- **Vocabulary (`/#/vocabulary`)** — a small reference catalog that distinguishes dictionary entries from the unverified legacy pose labels.
- **Dynamic Studio (`/#/dynamic-studio`)** — record timestamped 21-point landmark sequences, enter your own labels, preview, edit, delete, store in IndexedDB, and validate JSON imports/exports. Its optional personal matcher compares a temporary test sequence with your saved examples after minimum-sample and internal separability checks. It is experimental, stays local, and does not change the five fixed static rules.
- **Home and About** — product overview, current architecture, privacy boundaries, and limitations.

The data module contains additional illustrative pose/phrase definitions; only the five labels above are active in live recognition.

## Run locally

Requirements: a current Node.js release and npm.

```bash
npm ci
npm run dev
```

Open the local Vite URL (normally `http://localhost:5173`). Camera and microphone APIs require a secure context: localhost or HTTPS. Camera access begins only after the user selects the camera button.

Useful commands:

```bash
npm test       # Node built-in tests for pose rules, recordings, and personal matcher
npm run build  # production assets in dist/
npm run preview
```

All nine route paths (including not-found) can also be rendered in the SSR smoke check:

```bash
npx vite build --config vite.ssr.config.js
node smoke-dist/ssr-check.js
```

## Speech input and privacy

Conversation’s speech input uses the browser’s `SpeechRecognition` or `webkitSpeechRecognition` API when available. The UI requires an explicit checkbox acknowledgement before enabling the microphone. **The browser or its recognition provider may process audio outside the device.** SignSpeak does not store raw audio; provider behavior, availability, language coverage, and permissions vary by browser and operating system. If that processing is not acceptable or the API is unavailable, use typing or the gesture phrase workflow.

Camera frames and live hand landmarks are processed in the browser and are not uploaded to a SignSpeak server. The app does not save camera footage. If you choose to record in Dynamic Studio, landmark sequences and your labels are stored in this browser’s IndexedDB database `signspeak-dynamic-gesture-studio`, object store `recordings`. JSON export creates a file on your device; sharing that file is your choice. Conversation messages last for the current app session and are cleared when the page reloads. Text-to-speech is also browser/OS provided; some voices may rely on provider-backed services. Check the privacy settings for your browser and selected voice.

## Architecture

```text
src/
  App.jsx                         Routes and app shell
  context/ConversationContext.jsx Session message store across routes
  components/                     Reusable UI, landmark views, conversation and speech controls
  data/                           Pose definitions, vocabulary, recording validation, local matcher, IndexedDB access
  hooks/
    useHandTracking.js            Local MediaPipe + five geometric pose rules + temporal gate
    useDynamicLandmarks.js        Separate local MediaPipe stream for Dynamic Studio
    useMediaStream.js             Camera permission, stream lifecycle, device errors
    useSpeechRecognition.js       Browser speech-to-text adapter
    useSpeechSynthesis.js         Browser speech output adapter
  pages/                          Home, Recognition, Conversation, Speech, Emergency, About, Vocabulary, Dynamic Studio
  styles/                         Shared responsive design and motion preferences
  utils/landmarkCanvas.js         Skeleton drawing for Dynamic Studio playback
public/mediapipe/                 Local MediaPipe Hands JS, graph, WASM and model assets
smoke/                            SSR route check and local detector fixture
 tests/                            Node built-in static, recording, and personal-matcher tests
```

No SignSpeak backend or paid API is required. React, Vite, and React Router are the direct app dependencies. MediaPipe assets are served locally from `public/mediapipe/`.

## Testing and validation

Run `npm test`, `npm run build`, and the SSR smoke commands above. `TESTING.md` contains a manual test checklist for live camera, browser microphone, voice output, privacy, navigation, storage, and responsive behavior. `HACKATHON.md` contains an architecture diagram, honest demo flow, pitch outline, limitations, and team role split.

The committed Node tests use synthetic landmarks to check the five fixed angle rules, unknown rejection, recording schema validation, and the experimental personal matcher’s minimum-sample/separability logic. Synthetic geometry and the matcher’s leave-one-out sample agreement are **not** evidence of real-world recognition accuracy. A mocked-browser interaction pass has exercised dictated/interim message flow, explicit consent gating, permission errors, typed fallback, session routing, and one narrow mobile viewport. It does not replace testing with a physical webcam/microphone on target browsers.

## Known limitations

- Five generic static pose rules plus an experimental nearest-example comparison against user-labelled dynamic samples; no trained neural classifier, full sentence recognition, or complete ISL translation.
- Pose-to-word associations are legacy generic mappings and are not verified as authentic ISL signs. The vocabulary page links its dictionary references separately from recognizer labels.
- No held-out dataset, independent accuracy/false-positive measurement, or device-wide latency/FPS claim is available. Lighting, hand shape, framing, and camera quality affect performance.
- Speech recognition support and provider privacy behavior vary. Browser voices and speech synthesis can vary too.
- Conversation is held in memory for this app session, not encrypted or saved as a transcript.
- Dynamic Studio’s personal matcher is a local nearest-neighbor experiment, not neural model training or a verified recognizer. The internal sample agreement is not real-world accuracy; unclear matches and camera variation can cause errors.
- Emergency phrases do not contact responders or emergency services.
- The interface now uses a coordinated premium-dark palette across the main conversation, emergency, voice-agent, sentence, navigation, and shared surfaces. Final device contrast/accessibility review remains part of the manual checklist.
- No project `LICENSE` file is currently included. Third-party assets retain their own licenses/notices.
- `npm audit` reports 4 findings (3 moderate, 1 high). The available fixes require major upgrades (Vite 5→8 and React Router 6→7), so these remain unresolved to preserve the requested architecture until a planned compatibility migration.
