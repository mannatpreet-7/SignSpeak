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
    id: 'tts',
    icon: 'wave',
    title: 'Browser speech output',
    body: 'Send accepted pose phrases or your typed text to the browser’s speech synthesizer, with voice and playback controls where the browser supports them.',
    accent: 'cyan',
  },
  {
    id: 'privacy',
    icon: 'shield',
    title: 'Camera data stays local',
    body: 'Camera frames and hand landmarks are processed in this browser and are not sent to a SignSpeak server. Optional browser speech recognition has separate provider privacy behavior.',
    accent: 'mint',
  },
  {
    id: 'library',
    icon: 'grid',
    title: 'Small, transparent pose set',
    body: 'Five legacy static hand poses are accepted by the current geometric rules. Dynamic Studio also offers an optional local nearest-example experiment using user-labelled sequences; it does not alter the static rules or provide verified sign-language recognition.',
    accent: 'violet',
  },
  {
    id: 'conversation',
    icon: 'message',
    title: 'Shared conversation',
    body: 'Bring typed messages, browser-dictated speech, and accepted pose phrases into one session conversation; use browser speech output to read messages aloud.',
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
    body: 'The interface includes keyboard focus styling, reduced-motion rules, labels, and responsive layouts. This prototype has not been independently accessibility-certified.',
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
    title: 'Match a pose',
    body: 'Hand-joint angles are compared with five fixed, hand-written pose rules. Unmatched or ambiguous poses are withheld; this is not a trained neural classifier.',
    icon: 'grid',
  },
  {
    n: '04',
    title: 'Communicate',
    body: 'Accepted phrases can be added to a session conversation and read aloud by the browser’s speech synthesizer.',
    icon: 'wave',
  },
]

export const TECH_STACK = [
  { name: 'React 18', role: 'UI runtime', tone: 'cyan' },
  { name: 'Vite 5', role: 'Build tooling', tone: 'violet' },
  { name: 'React Router 6', role: 'Client-side routes', tone: 'blue' },
  { name: 'MediaPipe Hands', role: 'Local hand landmarks', tone: 'mint' },
  { name: 'Web Speech APIs', role: 'Browser speech input/output', tone: 'amber' },
  { name: 'IndexedDB', role: 'Local dynamic recording library', tone: 'rose' },
]

export const STATS = [
  { value: '5', label: 'Fixed static pose rules' },
  { value: '21', label: 'Landmarks per tracked hand' },
  { value: 'Local', label: 'Camera/landmark processing' },
  { value: '0', label: 'Paid API dependencies' },
]

export const GESTURE_COUNT = GESTURES.length
