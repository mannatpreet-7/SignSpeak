import { GESTURES } from './gestures.js'

export const FEATURES = [
  {
    id: 'vision',
    icon: 'camera',
    title: 'Local hand-landmark tracking',
    body: 'MediaPipe Hands extracts 21 hand landmarks in the browser. Tracking speed and quality depend on the device, lighting, framing, and hand visibility.',
    accent: 'blue',
  },
  {
    id: 'model',
    icon: 'spark',
    title: 'Trained ASL fingerspelling model',
    body: 'A small neural network trained on ~40,000 landmark frames recognises the 26 letters of the ASL manual alphabet with ~95% held-out accuracy — running entirely on your device, with no server round-trip.',
    accent: 'violet',
  },
  {
    id: 'tts',
    icon: 'wave',
    title: 'Speak the letters you spell',
    body: 'Recognised letters are spelled into words and read aloud by the browser’s speech synthesizer, with voice, pitch, rate and volume controls where the browser supports them.',
    accent: 'cyan',
  },
  {
    id: 'privacy',
    icon: 'shield',
    title: 'Camera data stays local',
    body: 'Camera frames and hand landmarks are processed in this browser and are not sent to a SignSpeak server. Optional browser speech recognition has separate provider privacy behaviour.',
    accent: 'mint',
  },
  {
    id: 'sentences',
    icon: 'message',
    title: 'Sentence decoding',
    body: 'Sign continuously and SignSpeak segments the stream: a short pause ends a word, a longer pause ends the sentence. A small dictionary corrects common fingerspelling slips, and the finished sentence is displayed and spoken aloud.',
    accent: 'cyan',
  },
  {
    id: 'library',
    icon: 'grid',
    title: 'Letters and whole-hand signs',
    body: 'Fingerspell letters A–Z, or sign whole-hand words such as Yes, Okay, Call me and I love you. Both vocabularies are documented with a description of each shape.',
    accent: 'blue',
  },
  {
    id: 'conversation',
    icon: 'message',
    title: 'Shared conversation',
    body: 'Bring spelled words, typed messages, browser-dictated speech, and accepted signs into one session conversation; use browser speech output to read messages aloud.',
    accent: 'amber',
  },
  {
    id: 'emergency',
    icon: 'heart',
    title: 'Prepared emergency phrases',
    body: 'Choose, speak, copy, or share a prepared message. SignSpeak does not call responders or contact anyone on your behalf.',
    accent: 'rose',
  },
  {
    id: 'a11y',
    icon: 'access',
    title: 'Accessibility foundations',
    body: 'The interface includes keyboard focus styling, reduced-motion rules, labels, and responsive layouts. This project has not been independently accessibility-certified.',
    accent: 'blue',
  },
]

export const STEPS = [
  {
    n: '01',
    title: 'Capture',
    body: 'After you grant camera permission, video is read locally by the browser; SignSpeak does not upload or store the camera footage.',
    icon: 'camera',
  },
  {
    n: '02',
    title: 'Detect',
    body: 'MediaPipe Hands locates one hand and supplies 21 landmark coordinates to the page.',
    icon: 'hand',
  },
  {
    n: '03',
    title: 'Classify',
    body: 'Landmarks are normalised for position, scale and rotation, then scored by the trained model (letters) or geometric rules (whole-hand signs). Unclear shapes are withheld.',
    icon: 'spark',
  },
  {
    n: '04',
    title: 'Communicate',
    body: 'Letters and signs are segmented into words and sentences, corrected against a small dictionary, then displayed and read aloud in the shared conversation.',
    icon: 'wave',
  },
]

export const TECH_STACK = [
  { name: 'React 18', role: 'UI runtime', tone: 'cyan' },
  { name: 'Vite 5', role: 'Build tooling', tone: 'violet' },
  { name: 'React Router 6', role: 'Client-side routes', tone: 'blue' },
  { name: 'MediaPipe Hands', role: 'Local hand landmarks', tone: 'mint' },
  { name: 'scikit-learn MLP', role: 'Trained fingerspelling model', tone: 'amber' },
  { name: 'Web Speech APIs', role: 'Browser speech input/output', tone: 'rose' },
]

export const STATS = [
  { value: '26', label: 'ASL letters recognised' },
  { value: '~95%', label: 'Held-out accuracy' },
  { value: '21', label: 'Landmarks per tracked hand' },
  { value: 'Local', label: 'On-device processing' },
]

export const GESTURE_COUNT = GESTURES.length
