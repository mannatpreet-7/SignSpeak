import test from 'node:test'
import assert from 'node:assert/strict'
import { classifyPersonalSequence, evaluatePersonalMatcher } from '../src/data/dynamicMatcher.js'

function sample(label, variation = 0, distinctShape = true) {
  const frames = []
  for (let frame = 0; frame < 12; frame += 1) {
    const phase = frame / 11
    const landmarks = Array.from({ length: 21 }, (_, index) => {
      const row = Math.floor(index / 5)
      let x = (index % 5) * 0.1 + variation * 0.001
      let y = row * 0.15 + variation * 0.001
      if (index === 9) y = 1
      if (distinctShape && label === 'help' && index === 8) y = 1.65
      if (distinctShape && label === 'hello' && index === 8) y = 0.35
      if (distinctShape && label === 'help') x += phase * 0.7
      return { x, y, z: (index % 3) * 0.025 + variation * 0.0005 }
    })
    frames.push({ t: frame * 60, landmarks })
  }
  return {
    id: `${label}-${variation}`,
    englishMeaning: label,
    categoryId: 'user-label',
    frames,
  }
}

const separatedSet = [sample('hello', 0), sample('hello', 1), sample('hello', 2), sample('help', 0), sample('help', 1), sample('help', 2)]

test('personal matcher requires at least three examples for two distinct user labels', () => {
  assert.equal(evaluatePersonalMatcher([sample('hello', 0), sample('hello', 1)]).ready, false)
  assert.equal(evaluatePersonalMatcher([...separatedSet.slice(0, 3), ...separatedSet.slice(3, 5)]).ready, false)
})

test('personal matcher passes separated repeated examples and identifies nearest user label', () => {
  const readiness = evaluatePersonalMatcher(separatedSet)
  assert.equal(readiness.ready, true)
  assert.equal(readiness.matcherVersion, 1)
  assert.ok(readiness.looScore >= 0.8)
  assert.equal(classifyPersonalSequence(sample('hello', 4).frames, separatedSet).label, 'hello')
  assert.equal(classifyPersonalSequence(sample('help', 4).frames, separatedSet).label, 'help')
  const unrelated = sample('hello', 7).frames.map((frame) => ({
    ...frame,
    landmarks: frame.landmarks.map((point, index) => ({ ...point, y: point.y + (index === 8 ? 12 : 0) })),
  }))
  assert.equal(classifyPersonalSequence(unrelated, separatedSet), null)
})

test('personal matcher blocks overlapping labels at the internal sample check', () => {
  const overlapping = [
    sample('hello', 0, false), sample('hello', 1, false), sample('hello', 2, false),
    sample('help', 0, false), sample('help', 1, false), sample('help', 2, false),
  ]
  assert.equal(evaluatePersonalMatcher(overlapping).ready, false)
})

test('malformed or stationary landmarks do not produce a match', () => {
  const invalid = [{ t: 0, landmarks: [{ x: 0, y: 0, z: 0 }] }]
  assert.equal(classifyPersonalSequence(invalid, separatedSet), null)
  const stationary = Array.from({ length: 12 }, (_, t) => ({ t, landmarks: Array.from({ length: 21 }, () => ({ x: 0, y: 0, z: 0 })) }))
  assert.equal(classifyPersonalSequence(stationary, separatedSet), null)
})
