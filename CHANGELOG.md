# Changelog

Meaningful product and engineering changes are recorded here. Dates use the project’s working date.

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
