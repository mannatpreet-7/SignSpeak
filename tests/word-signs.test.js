import test from 'node:test'
import assert from 'node:assert/strict'

import { classifyWordSign } from '../src/data/wordSigns.js'
import { SIGN_LIBRARY, matchSignPattern } from '../src/data/signLibrary.js'

function thumbPoints(shape) {
  if (shape === 'folded') return [{ x: 0.72, y: 0.5, z: 0 }, { x: 0.82, y: 0.5, z: 0 }, { x: 0.75, y: 0.56, z: 0 }]
  if (shape === 'up') return [{ x: 0.62, y: 0.5, z: 0 }, { x: 0.66, y: 0.44, z: 0 }, { x: 0.70, y: 0.36, z: 0 }]
  if (shape === 'down') return [{ x: 0.62, y: 0.5, z: 0 }, { x: 0.66, y: 0.56, z: 0 }, { x: 0.70, y: 0.64, z: 0 }]
  return [{ x: 0.72, y: 0.5, z: 0 }, { x: 0.82, y: 0.5, z: 0 }, { x: 0.92, y: 0.5, z: 0 }]
}

function makeHand({ fingers, thumb }) {
  const points = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.5, z: 0 }))
  points[0] = { x: 0.5, y: 0.5, z: 0 }
  const chains = [[5, 6, 8], [9, 10, 12], [13, 14, 16], [17, 18, 20]]
  chains.forEach(([mcp, pip, tip], index) => {
    const x = 0.24 + index * 0.16
    points[mcp] = { x, y: 0.62, z: 0 }
    points[pip] = { x, y: 0.5, z: 0 }
    points[tip] = fingers[index] ? { x, y: 0.38, z: 0 } : { x: x - 0.1, y: 0.44, z: 0 }
  })
  const [mcp, ip, tip] = thumbPoints(thumb)
  points[2] = mcp
  points[3] = ip
  points[4] = tip
  return points
}

const cases = [
  { name: 'open palm', fingers: [true, true, true, true], thumb: 'out', id: 'hello' },
  { name: 'four', fingers: [true, true, true, true], thumb: 'folded', id: 'four' },
  { name: 'thumbs up', fingers: [false, false, false, false], thumb: 'up', id: 'yes' },
  { name: 'thumbs down', fingers: [false, false, false, false], thumb: 'down', id: 'no' },
  { name: 'peace', fingers: [true, true, false, false], thumb: 'folded', id: 'peace' },
  { name: 'point', fingers: [true, false, false, false], thumb: 'folded', id: 'point' },
  { name: 'fist', fingers: [false, false, false, false], thumb: 'folded', id: 'fist' },
  { name: 'call me', fingers: [false, false, false, true], thumb: 'out', id: 'call' },
  { name: 'i love you', fingers: [true, false, false, true], thumb: 'out', id: 'love' },
  { name: 'rock on', fingers: [true, false, false, true], thumb: 'folded', id: 'rock' },
  { name: 'three', fingers: [true, true, false, false], thumb: 'out', id: 'three' },
]

for (const pose of cases) {
  test(`whole-hand classifier recognises ${pose.name}`, () => {
    const result = classifyWordSign(makeHand(pose))
    assert.equal(result?.sign?.id, pose.id)
    assert.equal(result?.quality, 'clear')
  })
}

test('sentence decoding can exclude letter-shaped signs', () => {
  assert.equal(classifyWordSign(makeHand({ fingers: [true, true, true, true], thumb: 'out' }))?.sign?.id, 'hello')
  assert.equal(classifyWordSign(makeHand({ fingers: [true, true, true, true], thumb: 'out' }), { excludeLetterOverlap: true }), null)
  // shaka ≈ letter Y and OK ≈ letter F, so both are withheld while decoding a sentence
  assert.equal(classifyWordSign(makeHand({ fingers: [false, false, false, true], thumb: 'out' }), { excludeLetterOverlap: true }), null)
  // thumbs up does not look like a letter, so it survives the filter
  assert.equal(classifyWordSign(makeHand({ fingers: [false, false, false, false], thumb: 'up' }), { excludeLetterOverlap: true })?.sign?.id, 'yes')
})

test('OK ring is detected from thumb-index proximity', () => {
  const hand = makeHand({ fingers: [true, true, true, true], thumb: 'out' })
  // curl the index tip to the thumb tip; middle/ring/pinky stay extended
  hand[8] = { x: 0.9, y: 0.5, z: 0 }
  hand[4] = { x: 0.86, y: 0.5, z: 0 }
  const result = classifyWordSign(hand)
  assert.equal(result?.sign?.id, 'ok')
})

test('rejects an incomplete landmark set', () => {
  assert.equal(classifyWordSign(Array(20).fill({ x: 0, y: 0, z: 0 })), null)
})

test('sign library patterns and ids are unique', () => {
  const ids = SIGN_LIBRARY.map((sign) => sign.id)
  assert.equal(new Set(ids).size, ids.length)
  const visual = SIGN_LIBRARY.filter((sign) => sign.pattern !== 'ok')
  const keys = visual.map((sign) => `${sign.pattern}:${sign.orientation || ''}`)
  assert.equal(new Set(keys).size, keys.length)
})

test('pattern matching honours orientation', () => {
  const states = { thumb: true, index: false, middle: false, ring: false, pinky: false }
  assert.equal(matchSignPattern(states, { orientation: 'up' })?.id, 'yes')
  assert.equal(matchSignPattern(states, { orientation: 'down' })?.id, 'no')
})
