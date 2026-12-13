# SignSpeak — hackathon demo brief

## One-line description

SignSpeak is a privacy-conscious browser tool that recognises the **ASL manual alphabet** with an on-device neural network, spells and speaks your words, and describes every handshape — plus whole-hand phrase signs, browser dictation, and prepared emergency messages.

> **Update (2026-12-13):** the recogniser is now a trained ASL fingerspelling model (~95.6% held-out), running fully in-browser. The five geometric pose rules remain as the "Common signs" vocabulary. See `CHANGELOG.md` and `ml/README.md`.

## Problem and solution

A person who cannot rely on speech may need another way to share a short message with someone who does not know their communication method. SignSpeak explores one small, low-setup loop: a local camera tracker provides hand landmarks, transparent geometric rules accept a limited set of poses, and the selected phrase can be reviewed, spoken, or shared. Typed conversation remains available when camera or microphone features do not.

This prototype is not an interpreter, a complete sign-language translator, or a substitute for accessible communication support.

## Three-minute pitch outline

**0:00–0:25 — The barrier**  
Communication breaks down when one person cannot rely on speech and the other person does not know their preferred communication method. Tools should be transparent, quick to access, and respectful of the person’s control.

**0:25–0:50 — The product**  
SignSpeak connects a local hand-landmark tracker, five fixed geometric pose rules, browser text-to-speech, optional browser speech recognition, and a shared conversation. A separate Emergency page prepares messages for display, speech, copying, or sharing.

**0:50–1:45 — Demonstration**  
1. Open Live Recognition, grant camera permission, and show the landmark overlay.
2. Hold one of the five supported generic poses steady. Show the accepted phrase and explain that the matcher is a hand-written rule set, not a trained SignSpeak classifier.
3. Open Conversation and show the gesture-origin message, timestamp, and browser speech control.
4. Enable the speech-input consent checkbox, start listening, dictate a short phrase, and show the interim/final transcript and typed fallback.
5. Open Emergency, select a phrase, speak or copy it, and point out that no emergency service is contacted.

**1:45–2:20 — Engineering and privacy**  
Camera frames and landmarks stay in the browser. Dynamic Studio sequences are saved only when chosen, in local IndexedDB, and can be exported by the user. Browser speech recognition may send audio to a provider, so SignSpeak discloses that and requires opt-in. Browser voices also have provider-dependent behavior.

**2:20–2:45 — Evidence and limits**  
Show `npm test`, production build, SSR route checks, and the manual checklist. Be explicit: synthetic rule tests and mocked browser flows are integration evidence, not real-world accuracy evidence. Only five static mappings are active; there is no held-out user dataset, dynamic classifier, or complete ISL recognition.

**2:45–3:00 — Next step**  
Work with signers and Deaf/disabled users to gather consented, representative samples; evaluate errors and false accepts on held-out participants; improve accessibility and device coverage before expanding the vocabulary.

## Architecture

```mermaid
flowchart LR
  CAM[Camera permission] --> MP[MediaPipe Hands in browser]
  MP --> LM[21 hand landmarks]
  LM --> RULES[Five hand-written geometric pose rules]
  RULES -->|accepted phrase| SESSION[Session conversation context]
  MIC[User opt-in] --> SR[Browser SpeechRecognition]
  SR -->|interim and final text| SESSION
  TYPE[Typed messages] --> SESSION
  SESSION --> CHAT[Conversation UI and timestamps]
  CHAT --> TTS[Browser speechSynthesis]
  CHAT --> COPY[Copy or device share]
  STUDIO[Dynamic Studio capture] --> FRAMES[Timestamped landmark frames]
  FRAMES --> DB[User-selected IndexedDB storage]
  DB --> JSON[Validated user-managed JSON export]
```

There is no SignSpeak application server in these paths. Browser speech APIs are external trust boundaries: recognition and voice processing may depend on browser/OS providers.

## Current stack

- React 18, Vite 5, React Router 6 / HashRouter
- MediaPipe Hands local assets for landmark detection
- Hand-written joint-angle rules for five generic static pose mappings
- Browser `SpeechRecognition` / `webkitSpeechRecognition` and `speechSynthesis`, when available
- IndexedDB for opt-in local dynamic-recording storage; JSON validation in the browser
- Node’s built-in test runner for classifier and recording-validation tests

## Evidence to show (do not overclaim)

- `npm test`: five supported labels, one unknown pose, incomplete points, a coordinate transform case, and recording schema/whitelist validation.
- `npm run build`: production build.
- `npx vite build --config vite.ssr.config.js && node smoke-dist/ssr-check.js`: route render smoke check.
- `TESTING.md`: mocked browser checks and the not-yet-completed physical device checklist.
- No accuracy, false-positive, FPS, or latency headline is currently measured. Do not invent one in slides.

## Known limitations and likely Q&A

**Is the classifier a trained AI model?**  
No. MediaPipe Hands is used to estimate landmarks; the app’s five-pose mapping is a hand-written joint-angle rule set with temporal stability checks. It is not a trained SignSpeak classifier.

**Does it translate ISL?**  
No. The five outputs are generic legacy pose-to-phrase mappings and are not verified as authentic ISL signs. The vocabulary catalog separates official dictionary references from app labels.

**Where does the video go?**  
The camera stream is processed locally by the browser and is not uploaded to a SignSpeak server. Dynamic Studio stores landmarks only after the user saves a take.

**Is dictation on-device?**  
Not guaranteed. Browser speech-recognition implementations may process audio through a provider. The user sees this disclosure and must opt in before starting; they can type instead.

**Does Emergency Mode call anyone?**  
No. It only displays, speaks, copies, or shares the selected phrase. The system share sheet is a device feature; SignSpeak does not contact responders.

**How accurate is gesture recognition?**  
No held-out real-user dataset or accuracy/false-positive measurement is available. Current tests are synthetic geometry and integration checks. Lighting, pose variation, camera quality, and individual differences remain unquantified.

**What does Dynamic Studio learn?**  
The optional personal matcher now compares a temporary sequence with locally saved, user-labelled examples. It requires at least three examples for each of two or more labels and a leave-one-out sample-separation check. This is an experimental nearest-neighbor comparison—not a trained neural model, verified ISL recognition, or evidence of real-world accuracy. The static recognizer remains unchanged.

## Four-person work split

- **Member 1 — MediaPipe/recognition:** capture varied consented samples, evaluate the five current rules and unknown rejection, document failure cases. Do not add labels without evidence.
- **Member 2 — frontend/integration:** own the conversation and Emergency flow, session state, design consistency, keyboard/touch behavior, and production integration.
- **Member 3 — QA/reliability:** run the `TESTING.md` device/browser matrix; test permissions, error recovery, route cleanup, mobile, and assistive technology; log reproducible findings.
- **Member 4 — docs/demo/deployment:** align challenge scope, keep README/changelog current, rehearse the honest 3-minute demo, prepare deployment and the privacy/limitations slide.
