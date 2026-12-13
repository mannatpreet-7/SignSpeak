# Changelog

Meaningful product and engineering changes are recorded here. Dates use the project’s working date. Entries are reverse-chronological.

## 2026-12-13 — Continuous sentence decoding + gesture vocabulary

- Added a **Sentence** mode that decodes a continuous signing stream: letters and whole-hand signs accumulate into a live sentence, a short hand pause ends a word (~0.65 s) and a longer pause ends the sentence (~2 s), reported through a new `onBreak` segmentation signal.
- Added a dictionary decoder (`src/data/sentenceDecoder.js`) with edit-distance suggestions and conservative autocorrection (e.g. `HELO` → `HELLO`), plus sentence formatting; the finished sentence is displayed and spoken.
- Expanded gesture recognition from 5 to **12 whole-hand signs** (Hello, Yes, No, Okay, Call me, I love you, Rock on, Three, Peace, Point, Fist, Four) via a finger-extension pattern matcher (`src/data/signLibrary.js`, `src/data/wordSigns.js`); signs that overlap a letter are excluded from sentence decoding so words and letters never clash.
- Added `useSignSentence` state, a `SentenceDecoderPanel` with word/sentence controls and suggestion chips, and made **Sentences** the default Recognition mode.
- Rebuilt `useHandTracking` around three vocabularies (sentences / letters / signs) and migrated whole-hand detection to the new classifier.
- Added 22 tests (54 total) for gesture classification, pattern/orientation matching, edit distance, suggestions, autocorrection and sentence formatting.

## 2026-12-13 — Trained ASL fingerspelling model + recognition rebuild

- Replaced the five-rule-only recogniser with a **trained ASL fingerspelling model**: an MLP (42 → 384 → 256 → 26) trained on ~40,900 public MediaPipe landmark frames from three MIT-licensed datasets, reaching **95.6% held-out accuracy** (macro F1 95.8%).
- Added `ml/` — a reproducible training pipeline (`train.py`), a parity verifier (`verify_fixture.py`), a float16 re-export utility (`reexport.py`), dataset provenance (`data/README.md`), and a model card (`README.md`).
- Exported the network to `public/models/asl-fingerspelling.json` as base64 **float16** tensors (~320 KB) and implemented the forward pass in `src/data/aslModel.js`, so recognition runs entirely in the browser with no server and no WASM runtime.
- Added `src/data/aslLandmarks.js`, a landmark normaliser invariant to position, scale and **in-plane rotation**, kept in lock-step with the Python feature extraction (verified by `tests/asl-model.test.js`).
- Rebuilt the Recognition page around two vocabularies — **Finger-spelling (A–Z)** and **Common signs** — with a descriptive result card (letter, confidence, runner-up guesses, handshape description), a word/sentence builder, letter-by-letter speech, and a random-letter practice challenge.
- Added whole-hand phrase signs, the ASL manual alphabet reference, and alphabet descriptions (`src/data/aslAlphabet.js`); refreshed Home, About, Practice, Vocabulary and navigation copy to match.
- Added an **optional FastAPI backend** (`backend/`) that serves the same trained model (`/health`, `/model-card`, `/predict`).
- Added 3 dependency-free tests (32 total) including a check that the JavaScript forward pass reproduces scikit-learn to within 2e-2. Added an MIT `LICENSE` and a dataset/third-party notice.

## 2026-11-15 — Local personal gesture-matching experiment

- Added an opt-in Dynamic Studio nearest-example matcher over the user’s saved, user-labelled landmark sequences; testing takes remain in memory and are not saved automatically.
- Readiness requires at least three saved examples for each of at least two labels plus an internal leave-one-out sample agreement gate. The shown matcher version is explicit, results are described as unverified suggestions, and the experiment does not modify the five static recognition rules.
- Added dependency-free tests for minimum-sample requirements, separated versus overlapping synthetic samples, nearest-label matching, and malformed input. Synthetic results are not real-world accuracy evidence.
- Added a root React error boundary with generic reload/home recovery controls; updated the audit, README, hackathon notes, and testing checklist to state the feature boundary and record physical-device validation as still required.

## 2026-11-15 — P0 conversation integration

- Added browser-native speech-to-text in Conversation, with live interim text, selectable `en-IN` / `hi-IN` / `en-US` recognition language, microphone status, and permission/provider error guidance.
- Added an explicit opt-in acknowledgement and disclosure that browser speech recognition may process audio outside the device. Typed communication remains available without the API.
- Added a session-level conversation provider so typed, dictated, and accepted gesture messages share one thread across routes; included sender/source labels, timestamps, read-aloud controls, and clear history.
- Added 13 dependency-free Node tests for all five current static pose rules, unknown rejection, coordinate transform invariance, and dynamic recording validation.
- Hardened camera startup against repeated permission requests and route-unmount races; delayed streams are stopped instead of leaked.
- Added Emergency Mode with six selectable phrases, browser speech, copy, system-share support/fallback, and a clear statement that SignSpeak does not contact responders.
- Replaced unsupported performance/accuracy/AI claims and illustrative mock metrics with implementation-accurate product copy. Clarified that five generic static rules are active and Dynamic Studio records data only.
- Added the initial technical audit (`AUDIT.md`), accurate project guide (`README.md`), and manual/automated testing record (`TESTING.md`).

## 2026-11-15 — Premium dark theme and mobile navigation polish

- Unified shared surfaces and navigation around a high-contrast premium-dark palette; replaced light component surfaces in Conversation, Emergency, Voice Agent, and Sentence Panel.
- Improved mobile navigation semantics with a controlled navigation landmark and Escape-to-close behavior; a settled browser check confirms the menu unlocks body scrolling.
- Final verification after matcher and error-boundary updates: all 17 automated tests pass; the Vite production build succeeds; SSR renders all nine routes.
- Kept camera, MediaPipe, recognizer rules, vocabulary, and existing communication features intact.

## Existing functionality retained

- Local MediaPipe Hands tracking and the existing five-pose geometric static classifier.
- Browser text-to-speech controls and the existing navigation/page architecture.
- Vocabulary references and the isolated Dynamic Gesture Studio local recording, playback, IndexedDB, and validated JSON workflow.
