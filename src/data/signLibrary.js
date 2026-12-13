import { GESTURE_BY_ID } from './gestures.js'

/**
 * Whole-hand sign vocabulary recognised from a single frame of 21 landmarks.
 *
 * `pattern` is the finger-extension signature in [thumb, index, middle, ring,
 * pinky] order: '1' = extended, '0' = folded. 'ok' is a special ring shape.
 * `orientation` distinguishes signs that share a pattern (thumbs up vs down).
 *
 * `letterOverlap` marks signs that look like an ASL letter (open palm ≈ B,
 * peace ≈ V, fist ≈ A/S …). They are available in "Common signs" mode but are
 * excluded from sentence decoding so a letter is never mistaken for a word.
 */
export const SIGN_LIBRARY = [
  {
    id: 'hello', name: 'Open Palm', emoji: '🖐️', word: 'Hello', aka: 'Hello / Stop',
    description: 'An open, relaxed palm held toward the camera.',
    pattern: '11111', letterOverlap: true, gestureId: 'hello',
  },
  {
    id: 'yes', name: 'Thumbs Up', emoji: '👍', word: 'Yes', aka: 'Yes / Good',
    description: 'A closed fist with the thumb raised straight up.',
    pattern: '10000', orientation: 'up', letterOverlap: false, gestureId: 'yes',
  },
  {
    id: 'no', name: 'Thumbs Down', emoji: '👎', word: 'No', aka: 'No / Bad',
    description: 'A closed fist with the thumb pointing down.',
    pattern: '10000', orientation: 'down', letterOverlap: false, gestureId: null,
  },
  {
    id: 'ok', name: 'OK Sign', emoji: '👌', word: 'Okay', aka: 'All good',
    description: 'Thumb and index tips touching to form a ring, other fingers up.',
    pattern: 'ok', letterOverlap: true, gestureId: 'ok',
  },
  {
    id: 'call', name: 'Call Me', emoji: '🤙', word: 'Call me', aka: 'Shaka',
    description: 'Thumb and pinky extended, middle fingers folded.',
    pattern: '10001', letterOverlap: true, gestureId: 'call',
  },
  {
    id: 'love', name: 'I Love You', emoji: '🤟', word: 'I love you', aka: 'ILY sign',
    description: 'Thumb, index and pinky extended together.',
    pattern: '11001', letterOverlap: false, gestureId: 'love',
  },
  {
    id: 'rock', name: 'Rock On', emoji: '🤘', word: 'Rock on', aka: 'Sign of the horns',
    description: 'Index and pinky extended with the thumb folded over the middle fingers.',
    pattern: '01001', letterOverlap: false, gestureId: null,
  },
  {
    id: 'three', name: 'Three', emoji: '3️⃣', word: 'Three', aka: 'Number 3',
    description: 'Thumb, index and middle fingers extended.',
    pattern: '11100', letterOverlap: false, gestureId: null,
  },
  {
    id: 'peace', name: 'Peace', emoji: '✌️', word: 'Peace', aka: 'Two / Victory',
    description: 'Index and middle finger extended in a V shape.',
    pattern: '01100', letterOverlap: true, gestureId: 'peace',
  },
  {
    id: 'point', name: 'Point', emoji: '☝️', word: 'I need this', aka: 'One / Select',
    description: 'Index finger extended, all other fingers folded.',
    pattern: '01000', letterOverlap: true, gestureId: 'point',
  },
  {
    id: 'fist', name: 'Closed Fist', emoji: '✊', word: 'I need help', aka: 'Help',
    description: 'All fingers folded into a tight fist.',
    pattern: '00000', letterOverlap: true, gestureId: 'fist',
  },
  {
    id: 'four', name: 'Four', emoji: '4️⃣', word: 'Four', aka: 'Number 4',
    description: 'Four fingers extended with the thumb folded across the palm.',
    pattern: '01111', letterOverlap: true, gestureId: null,
  },
].map((sign) => ({ ...sign, gesture: sign.gestureId ? GESTURE_BY_ID[sign.gestureId] || null : null }))

export const SIGN_BY_ID = Object.fromEntries(SIGN_LIBRARY.map((sign) => [sign.id, sign]))

/** Signs that do not look like an ASL letter — safe to use while decoding a sentence. */
export const SENTENCE_SIGNS = SIGN_LIBRARY.filter((sign) => !sign.letterOverlap)

export function patternKey(states) {
  return [states.thumb, states.index, states.middle, states.ring, states.pinky]
    .map((extended) => (extended ? '1' : '0'))
    .join('')
}

/**
 * Match a finger-extension signature against the library.
 * `excludeLetterOverlap` is used by sentence decoding to avoid letter/word clashes.
 */
export function matchSignPattern(states, { orientation = null, isOk = false, excludeLetterOverlap = false } = {}) {
  if (isOk) {
    const ring = SIGN_BY_ID.ok
    if (!excludeLetterOverlap || !ring.letterOverlap) return ring
  }
  const key = patternKey(states)
  for (const sign of SIGN_LIBRARY) {
    if (sign.pattern === 'ok') continue
    if (sign.pattern !== key) continue
    if (sign.orientation && sign.orientation !== orientation) continue
    if (excludeLetterOverlap && sign.letterOverlap) continue
    return sign
  }
  return null
}
