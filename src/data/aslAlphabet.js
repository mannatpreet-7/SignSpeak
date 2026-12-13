/**
 * Human-readable descriptions of the 26 ASL fingerspelling handshapes.
 *
 * These strings describe the static hand shape the recognising model was
 * trained to detect. They are reference descriptions of the American manual
 * alphabet, not a statement of sign-language grammar.
 */
export const ASL_ALPHABET = [
  { letter: 'A', description: 'Closed fist with the thumb resting upright against the side of the index finger.', motion: false },
  { letter: 'B', description: 'Flat hand — four fingers straight and pressed together, thumb folded across the palm.', motion: false },
  { letter: 'C', description: 'Fingers and thumb curved to form a C, like holding a small cup.', motion: false },
  { letter: 'D', description: 'Index finger pointing up while the other fingers curve down to meet the thumb.', motion: false },
  { letter: 'E', description: 'Fingers bent at the knuckles with the tips resting on the thumb, forming a flattened O.', motion: false },
  { letter: 'F', description: 'Thumb and index finger touch to make a circle; middle, ring and pinky point up and apart.', motion: false },
  { letter: 'G', description: 'Index finger and thumb extended sideways and parallel, like a sideways pinch.', motion: false },
  { letter: 'H', description: 'Index and middle fingers extended together, pointing sideways.', motion: false },
  { letter: 'I', description: 'Pinky finger extended upward, other fingers closed into a fist.', motion: false },
  { letter: 'J', description: 'Pinky finger up, then trace the shape of a J in the air.', motion: true },
  { letter: 'K', description: 'Index and middle fingers up in a V with the thumb raised between them.', motion: false },
  { letter: 'L', description: 'Index finger pointing up and thumb extended sideways to form an L.', motion: false },
  { letter: 'M', description: 'Thumb tucked under the first three fingers, fingertips resting on the thumb.', motion: false },
  { letter: 'N', description: 'Thumb tucked under the index and middle fingers.', motion: false },
  { letter: 'O', description: 'Fingertips and thumb curved round to meet, forming an O.', motion: false },
  { letter: 'P', description: 'Index and middle fingers extended like a K, but angled downward.', motion: false },
  { letter: 'Q', description: 'Index finger and thumb extended like a G, but pointing downward.', motion: false },
  { letter: 'R', description: 'Index and middle fingers extended and crossed.', motion: false },
  { letter: 'S', description: 'Closed fist with the thumb wrapped across the front of the fingers.', motion: false },
  { letter: 'T', description: 'Thumb tucked between the index and middle fingers inside a fist.', motion: false },
  { letter: 'U', description: 'Index and middle fingers extended together, pointing straight up.', motion: false },
  { letter: 'V', description: 'Index and middle fingers extended and spread apart in a V.', motion: false },
  { letter: 'W', description: 'Index, middle and ring fingers extended and spread apart.', motion: false },
  { letter: 'X', description: 'Index finger bent into a hook, other fingers closed.', motion: false },
  { letter: 'Y', description: 'Thumb and pinky finger extended, the middle fingers closed.', motion: false },
  { letter: 'Z', description: 'Index finger drawn in the shape of a Z in the air.', motion: true },
]

export const ASL_ALPHABET_BY_LETTER = Object.fromEntries(ASL_ALPHABET.map((item) => [item.letter, item]))

export const ASL_LETTERS = ASL_ALPHABET.map((item) => item.letter)
