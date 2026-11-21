# SignSpeak testing checklist

## Automated checks

- [x] `npm test` — 17 dependency-free Node tests pass: five static pose rules and unknown rejection, recording validation, and personal-matcher minimum samples, synthetic separability, nearest-label matching, and malformed input.
- [x] `npm run build` — Vite production build passes after the personal matcher and error boundary edits.
- [x] Final-tree verification: all 17 tests pass; production build succeeds; SSR renders all nine routes; targeted 320, 390, 768, and 1280 px Dynamic Studio checks show no horizontal overflow; saved sample fixtures enable the matcher only after the internal gate; test matching stays disabled without camera; mobile Escape restores normal scrolling.
- [x] Isolated browser fault-injection confirmed the root error boundary renders generic reload/home recovery controls and does not show the thrown error detail.
- [x] Basic theme-token contrast calculation: key light text/status colors against the darkest named surfaces are at least 5.81:1; dark primary-button text against the darkest gradient stop is about 4.75:1. This is a targeted token check, not a complete WCAG audit of every state or actual display.
- [x] Final-tree SSR smoke test — all nine routes (`/`, `/recognition`, `/vocabulary`, `/dynamic-studio`, `/emergency`, `/speech`, `/conversation`, `/about`, and not-found) render.
- [x] Browser interaction with mocked speech recognizer — explicit consent gating, interim draft, final dictated message, stop, and typed fallback.
- [x] Browser error cases — mocked microphone-denied event produces a clear error and returns the UI to “Microphone off”; unsupported speech-recognition notice is shown.
- [x] Session integration — dictated and typed messages remain visible while navigating between Conversation and Recognition; an accepted synthetic open-palm pose adds “You · Gesture” to Conversation.
- [x] Responsive routes — all nine routes at 320, 390, 768, and 1280 px (36 checks) had no horizontal overflow; mobile emergency navigation works and Conversation speech controls stack vertically.
- [x] Mobile navigation exposes expanded state/controlled menu, closes on route change, and Escape closes it. Delayed browser check confirmed body scroll locking is `hidden` while open and returns to normal scrolling (`hidden auto` computed style) after effects settle.
- [x] Camera permission/unmount race — a delayed fake `getUserMedia()` resolution after navigating away has its tracks stopped; no uncaught errors.
- [x] Emergency Mode — six phrases render, selection updates the output, mocked browser speech receives the phrase, clipboard copy works, unsupported system-share falls back to copy, and the no-contact disclaimer is present.
- [x] Emergency page at 390 × 844 — no horizontal overflow.
- [x] Earlier speech, session, camera-race, Emergency, and responsive mocked-browser checks reported no uncaught page errors.

The browser checks use headless Chromium, a fake video device, and test doubles for browser speech recognition/MediaPipe results. They check integration logic, not physical-device accuracy or a real speech provider.

## Manual device/browser checklist — run before a public demo

### Camera and recognition

- [ ] Test a physical webcam in each target browser over localhost/HTTPS and deny then grant permission.
- [ ] Verify camera-off, no-camera, busy-camera, tracker-loading, hand-disappeared, pause/resume, stop, and route-away cleanup behavior.
- [ ] Try each of the five documented generic poses in both hands, at several distances/rotations and lighting conditions. Record failures and false acceptances; do not generalise from one person.
- [ ] Test unlisted poses and no-hand frames; confirm they do not add a phrase.
- [ ] Record FPS/latency only as observed device-specific measurements and do not present them as general performance.

### Browser speech and conversation

- [ ] On the target browser, leave speech consent unchecked and confirm the microphone cannot start.
- [ ] Read the provider-processing disclosure, then explicitly opt in, grant microphone permission, and try each offered recognition language.
- [ ] Confirm interim text is visibly distinguished from final messages and that Stop ends listening promptly.
- [ ] Deny microphone access and check recovery instructions; then send and read a typed message as fallback.
- [ ] Test browser speech output with the selected voice; verify pause/resume/stop and unsupported behavior.
- [ ] Send an accepted phrase from Recognition, visit Conversation, verify sender/source/time, and use Speak. Clear the conversation and confirm the explicit session-only behavior.

### Emergency Mode

- [ ] Select each of the six phrases on a physical target device; confirm the selected text is obvious and readable.
- [ ] Test browser speech with an available voice and verify the stop control.
- [ ] Test copy and the system share sheet in supported browsers; confirm that fallback copy is clear when sharing is unavailable.
- [ ] Confirm that users understand no ambulance/family/emergency service is contacted by SignSpeak.

### Dynamic Studio and privacy

- [ ] Record, discard, save, edit, replay, rename, delete, reload, export, and re-import a labelled landmark sample.
- [ ] On a physical device, collect at least three captures for each of two self-entered labels. Confirm the local leave-one-out sample check blocks overlapping sets and enables “Record test movement” only for a separable set; treat the displayed result as an unverified closest-example suggestion, not sign recognition or accuracy.
- [ ] Test empty captures, malformed JSON, unknown schema, duplicate IDs, and size limits. Confirm no raw video is saved.
- [ ] Inspect IndexedDB at `signspeak-dynamic-gesture-studio` and confirm records are local to this browser profile.

### Accessibility and layout

- [ ] Keyboard-only pass across nav, camera actions, consent checkbox, language control, transcript, composer, and playback controls.
- [ ] Screen-reader pass for live errors/status, final transcript messages, and control names.
- [ ] Check reduced-motion setting, contrast and text scaling at 200% zoom.
- [ ] Check widths around 320, 390, 768, and 1280 px on desktop/mobile browsers, including the recognition video and conversation composer.

Do not mark an unchecked item as verified without running it on an actual device/browser.
