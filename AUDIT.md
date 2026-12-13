# SignSpeak technical audit

**Scope:** pre-change audit of the existing React/Vite project, all `src/` modules (pages, components, hooks, data, and styles), package metadata/lockfile, local MediaPipe assets, and existing smoke-test setup.

## Update (2026-12-13) — trained model + recognition rebuild

- Recognition now runs a **trained ASL fingerspelling model** (MLP 42 → 384 → 256 → 26, ~95.6% held-out accuracy) fully in the browser from `public/models/asl-fingerspelling.json`; the earlier five-rule classifier remains as the "Common signs" vocabulary, not the only recogniser.
- Added `ml/` (reproducible training, export, parity fixtures, model card, dataset provenance) and an optional FastAPI `backend/`. The web app still needs no server.
- Landmark features are now invariant to position, scale and in-plane rotation; `tests/asl-model.test.js` proves the JavaScript inference matches scikit-learn to within 2e-2. Test count is 32.
- Fixed a latent bug where the rotation-alignment cancelled the wrong sign, leaving the feature rotation-dependent; corrected in both `ml/train.py` and `src/data/aslLandmarks.js`.
- Recognition UI rebuilt: mode toggle, descriptive result card, word/sentence builder, practice challenge, alphabet reference. Home/About/Practice/Vocabulary copy updated to match; added MIT `LICENSE`.
- Still true: not a complete sign-language translator; static handshapes only (J/Z are motion); accuracy is dataset held-out, not a device benchmark; no independent accessibility audit.

## First implementation slice (2026-11-15)

- Completed the P0 speech-input/session-conversation slice: explicit provider-processing disclosure and opt-in; interim/final dictated text; permission/unsupported handling; session messages shared across routes; accepted static pose phrases enter Conversation.
- Added P1 Emergency Mode with six prepared phrases and browser speech/copy/share actions; no responder contact is claimed.
- Hardened camera startup against duplicate requests and stopped late permission-resolution streams after route teardown.
- Added 13 Node tests, a manual QA checklist, and corrected unsupported performance, accuracy, model, and privacy copy.
- Verified: `npm test` (13 passing), production build, SSR rendering of all nine route paths, mocked Chromium interaction flows, synthetic accepted pose-to-conversation flow, camera teardown race, and 390px no-overflow route check. Physical camera/microphone and actual browser speech provider remain untested.

## Current implementation

- React 18 + Vite 5 + React Router 6 (HashRouter); no runtime backend.
- Routes: Home, Recognition, Vocabulary, Dynamic Studio, Emergency, Speech, Conversation, About, and 404.
- Recognition uses local MediaPipe Hands and 21 landmarks, then a hand-written joint-angle threshold classifier for five legacy static poses. It has temporal stability, a cooldown/re-arm policy, unknown rejection, landmark overlay, camera error messages, transcript, sentence builder, and optional speech output. This is **not** a trained neural classifier or complete ISL recognition.
- Text-to-speech uses browser `speechSynthesis`, with voices, pitch/rate/volume, presets, local settings persistence, and in-memory history.
- Conversation supports two manually selected typed senders plus browser-dictated and accepted gesture messages in shared session state; it shows timestamps and provides per-message speech output. Dictation requires opt-in because browser/provider audio processing may be external.
- Emergency Mode offers six prepared phrases with speech/copy/share actions and no claim that responders are contacted.
- Vocabulary is a small, provenance-labelled catalog; dictionary references are kept separate from the legacy recognizer mappings.
- Dynamic Studio remains an independent one-hand recorder with timestamped sequences, user labels, playback, IndexedDB persistence, and validated JSON import/export. An optional versioned nearest-example matcher now compares temporary takes with saved samples after minimum-example and leave-one-out separability gates; it does not alter static recognition or claim verified ISL.
- Camera streams and MediaPipe inference run in the browser. Existing camera permission/device errors are handled. Speech services are browser-provided and may have different processing/privacy behavior by browser.

## Pre-change findings and disposition

### P0 — End-to-end communication · resolved in this slice
- Before changes, browser speech-to-text was absent, Conversation used page-local state, and accepted recognition phrases could not be heard/reviewed there.
- Added an explicit, disclosed microphone workflow and a session-scoped conversation store. Browser speech recognition is not represented as guaranteed offline.

### P0 — Recognition truth and robustness
- The active recognizer contains five rule-based labels; the 12-entry pose illustration catalog is not 12 active recognitions.
- Landmark matching is based on absolute joint-angle cutoffs, not a scale/rotation-normalised feature vector. Unknowns are rejected and temporal smoothing exists, but there is no held-out gesture dataset or measured accuracy/false-positive rate.
- Do not invent/automatically assign sign meanings or advertise a probability/real-world accuracy. Dynamic Studio now offers a separate versioned nearest-example personal experiment; its leave-one-out sample agreement is explicitly not accuracy, and it must not change the five static labels without real positive/negative-device validation.

### P1 — Reliability, data and accessibility
- Static and Dynamic Studio have separate MediaPipe script loaders, asset checks, drawing code, and Hands instances. They are route-isolated, but some infrastructure is duplicated.
- `useMediaStream` now coalesces duplicate starts and stops a late-resolving stream after route teardown. Physical device disconnection and broader camera lifecycle behavior still need testing.
- Added a root React error boundary with a user-facing reload/home recovery screen; it does not replace route-level error/status handling. SSR smoke coverage remains structural; 17 Node tests cover static rules, recording validation, and the personal matcher. Browser interaction checks remain documented but are not yet a committed automated suite.
- Accessibility foundations exist (skip link, keyboard focus styles, reduced-motion CSS, labels), but live status/semantic patterns and tab behavior still need a route-by-route assistive-technology audit. All nine routes were checked at 320, 390, 768, and 1280 px for horizontal overflow; physical devices and broader screen-reader coverage remain outstanding.
- The shared visual layer now applies a coordinated premium-dark palette; Communication, Emergency, Voice Agent, and Sentence Panel styles were updated to remove conflicting light surfaces. A full assistive-technology and target-device contrast review remains outstanding.

### P1 — Product copy and demonstrated functionality
- Pre-change copy contained unsupported metrics and library claims (including static mock “96%”/“28 FPS”, 30 FPS, sub-100 ms, 12 active gestures, and TensorFlow.js). Those claims and the unsupported hospital anecdote/MIT claim were removed or clarified in this slice.
- Speech output/recognition are browser/OS services with varying provider behavior; the UI now discloses speech-recognition processing before microphone activation and notes voice-provider variability.
- The project still has no `LICENSE` file. The premium-dark visual pass is implemented; target-device contrast review remains on the manual checklist.

### Dependencies and baseline
- Direct runtime dependencies are React, React DOM, and React Router; Vite/React plugin are build tools. No extra model/service dependency is needed for the planned P0 integration.
- `npm run build` passes. The SSR smoke script passes for all nine paths, including Emergency and 404.
- `npm audit` reports 4 findings (3 moderate, 1 high) in Vite/esbuild and React Router. The available fixes require moving from Vite 5 to Vite 8 and React Router 6 to 7, which conflicts with the requested architecture; these remain an explicit risk rather than taking unreviewed major upgrades.

## Prioritised plan

1. **P0 — completed:** browser speech-to-text with explicit provider-processing disclosure, opt-in, interim/final messages, unsupported/permission handling; shared session conversation for typed, dictated, and accepted gesture phrases.
2. **P0 follow-up:** strengthen recognition features only with realistic positive/negative sample validation; retain the five labels and explicit unknown rejection until evidence supports changes. Existing joint-angle rules are mathematically invariant to uniform scaling and translation; this alone does not establish real-world robustness.
3. **P1 — in progress:** Emergency Mode is implemented and mocked-browser checked; camera request/unmount race is hardened; responsive layouts have been checked at four widths; the premium-dark pass is implemented. Remaining: add an app-level error boundary and broader committed browser tests; audit assistive-technology behavior and physical-device performance.
4. **P2 — bounded experiment implemented:** a versioned local nearest-example matcher is isolated to Dynamic Studio, derives from IndexedDB samples, requires three examples for each of two or more labels plus a leave-one-out sample agreement gate, and never changes static recognition. Remaining: collect diverse real-device samples and manually assess usability/separability before considering any expansion. Learning content still requires sourced media/licensing/ISL review.

## Files changed in this implementation slice

- New: `src/hooks/useSpeechRecognition.js`, `src/context/ConversationContext.jsx`, `src/pages/Emergency.jsx` and `.css`, `src/data/dynamicMatcher.js`, `src/components/ErrorBoundary.jsx` and `.css`, `tests/dynamic-matcher.test.js`, `tests/gesture-classifier.test.js`, `tests/dynamic-recordings.test.js`, `TESTING.md`, `CHANGELOG.md`.
- Modified: `src/main.jsx`, `src/App.jsx`, `src/pages/Communication.jsx` and `.css`, `src/pages/Recognition.jsx` and `.css`, `src/pages/Emergency.css`, `src/pages/DynamicGestureStudio.jsx` and `.css`, `src/hooks/useMediaStream.js`, `src/hooks/useSpeechSynthesis.js`, `src/pages/Speech.jsx`, `src/components/DetectedCard.jsx`, `src/components/Viewport.jsx`, `src/components/Hero.jsx` and `.css`, `src/components/Footer.jsx`, `src/components/Navbar.jsx` and `.css`, `src/components/VoiceAgentPanel.css`, `src/components/SentencePanel.css`, `src/data/features.js`, `src/data/gestures.js`, `src/pages/Home.jsx`, `src/pages/About.jsx`, `src/styles/premium.css`, `index.html`, `package.json`, and `smoke/ssr-check.jsx`.
- Documentation: `AUDIT.md` (this report), `README.md`, `CHANGELOG.md`, and `TESTING.md`.
