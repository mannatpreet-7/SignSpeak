# SignSpeak testing checklist

## Automated checks

- [x] `npm test` — 54 dependency-free Node tests pass:
  - the five geometric whole-hand pose rules and unknown/partial rejection,
  - the **gesture vocabulary**: 12 whole-hand signs from finger-extension patterns, orientation (thumbs up/down), OK-ring detection, and the letter-overlap filter used by sentence decoding,
  - the **sentence decoder**: edit distance, ranked suggestions, conservative autocorrection, ambiguity handling and sentence formatting,
  - dynamic recording validation and the personal (leave-one-out) matcher,
  - stability-gate timing/rearm behaviour and One Euro landmark smoothing,
  - the **trained ASL model**: valid export, translation/scale/rotation invariance of the landmark normaliser, and a forward-pass parity check proving the JavaScript inference reproduces scikit-learn to within 2e-2.
- [x] `npm run build` — Vite production build succeeds.
- [x] SSR smoke test — all nine routes (`/`, `/recognition`, `/vocabulary`, `/practice`, `/dynamic-studio`, `/emergency`, `/speech`, `/conversation`, `/about`) plus not-found render.
- [x] `python ml/verify_fixture.py` — regenerates `ml/artifacts/fixture.json` from the saved model; consumed by `tests/asl-model.test.js`.

The automated tests check logic and numerics. They are **not** evidence of real-world recognition accuracy or device performance.

## ML pipeline checks

- [x] `python ml/train.py --mirror --augment 4 --epochs 240` trains and exports the browser model, backend bundle, and `ml/artifacts/metrics.json`.
- [x] Reported held-out accuracy ≈95.6% on a stratified 20% hold-out (per-letter report and confusion matrix in `ml/artifacts/metrics.json`).
- [ ] Re-run training after any change to the landmark normaliser, and re-run `python ml/verify_fixture.py` before `npm test`.
- [ ] If a dataset is unavailable, confirm `train.py` skips it and still trains as long as one source is present.

## Manual device/browser checklist — run before a public demo

### Camera and recognition

- [ ] Test a physical webcam in each target browser over localhost/HTTPS; deny then grant permission.
- [ ] Verify camera-off, no-camera, busy-camera, tracker-loading, hand-disappeared, pause/resume, stop, and route-away cleanup behaviour.
- [ ] In **Sentences** mode, fingerspell a short sentence (e.g. `MY NAME` …), confirm letters add to the live word, a brief hand drop inserts a space, and a longer pause ends and speaks the sentence.
- [ ] Confirm dictionary correction fixes an obvious slip (spell `HELO`, drop the hand, see `HELLO`) and that suggestion chips insert the chosen word.
- [ ] In **Finger-spelling** mode, spell several words (e.g. `HELLO`, `SIGN`, `WATER`) and confirm letters commit once, words build, Space commits, and speech reads letters/words.
- [ ] Try every letter in both hands and at several distances/rotations; note which letters are confused (M/N/S/T are the hardest for the x/y model).
- [ ] In **Common signs** mode, verify each of the 12 signs (Hello, Yes, No, Okay, Call me, I love you, Rock on, Three, Peace, Point, Fist, Four) commits its word and is not added twice while held.
- [ ] Confirm the practice challenge recognises the requested letter and that unclear poses are withheld.
- [ ] Record FPS/latency only as observed device-specific measurements; do not present them as general performance.

### Browser speech and conversation

- [ ] On the target browser, leave speech consent unchecked and confirm the microphone cannot start.
- [ ] Read the provider-processing disclosure, opt in, grant microphone permission, and try each recognition language.
- [ ] Confirm interim text is visibly distinguished from final messages and that Stop ends listening promptly.
- [ ] Deny microphone access and check recovery instructions; send a typed message as fallback.
- [ ] Test speech output with the selected voice; verify pause/resume/stop and unsupported behaviour.
- [ ] Commit a word and a sign phrase from Recognition, visit Conversation, verify sender/source/time, then Clear and confirm the session-only behaviour.

### Emergency Mode

- [ ] Select each prepared phrase on a physical device; confirm the selected text is obvious and readable.
- [ ] Test browser speech with an available voice and verify the stop control.
- [ ] Test copy and the system share sheet/fallback.
- [ ] Confirm users understand no ambulance/family/emergency service is contacted by SignSpeak.

### Dynamic Studio and privacy

- [ ] Record, discard, save, edit, replay, rename, delete, reload, export, and re-import a labelled landmark sample.
- [ ] Collect at least three captures for each of two labels; confirm the local leave-one-out check blocks overlapping sets and enables testing only for a separable set.
- [ ] Inspect IndexedDB at `signspeak-dynamic-gesture-studio`; confirm records are local to this browser profile and no raw video is saved.

### Backend (optional)

- [ ] `uvicorn backend.app:app --port 8000` starts and `GET /health` returns 26 classes.
- [ ] `POST /predict` with 21 landmarks returns a letter whose probabilities match the in-browser result.

### Accessibility and layout

- [ ] Keyboard-only pass across nav, camera actions, consent checkbox, language control, transcript, builder controls, and playback.
- [ ] Screen-reader pass for live errors/status, result card, and control names.
- [ ] Check reduced-motion setting, contrast, and 200% zoom.
- [ ] Check widths around 320, 390, 768, and 1280 px, including the video, result card, and letter grid.

Do not mark an unchecked item as verified without running it on an actual device/browser.
