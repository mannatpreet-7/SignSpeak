import test from 'node:test'
import assert from 'node:assert/strict'
import { buildLandmarkKnnModel, classifyLandmarkKnn } from '../src/data/gestureKnn.js'
import { extractLandmarkFeatures } from '../src/data/landmarkFeatures.js'
import { RecognitionStabilityGate } from '../src/data/recognitionStability.js'

function openHand(offset = 0) {
  const raw = [
    [0.50, 0.86, 0], [0.43, 0.75, 0], [0.36, 0.67, 0], [0.30, 0.60, 0], [0.24, 0.53, 0],
    [0.39, 0.57, 0], [0.37, 0.45, 0], [0.36, 0.33, 0], [0.35, 0.21, 0],
    [0.50, 0.54, 0], [0.50, 0.41, 0], [0.50, 0.28, 0], [0.50, 0.15, 0],
    [0.61, 0.57, 0], [0.63, 0.45, 0], [0.65, 0.33, 0], [0.67, 0.22, 0],
    [0.70, 0.62, 0], [0.73, 0.52, 0], [0.76, 0.42, 0], [0.79, 0.32, 0],
  ]
  return raw.map(([x, y, z], i) => ({ x: x + offset * ((i % 3) - 1) * 0.0001, y, z }))
}

function fistHand(offset = 0) {
  const hand = openHand(offset)
  for (const ids of [[5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]]) {
    const [mcp, pip, dip, tip] = ids
    const base = hand[mcp]
    hand[pip] = { x: base.x + 0.02, y: base.y + 0.02, z: base.z }
    hand[dip] = { x: base.x + 0.025, y: base.y + 0.045, z: base.z }
    hand[tip] = { x: base.x + 0.01, y: base.y + 0.055, z: base.z }
  }
  hand[4] = { x: hand[3].x + 0.01, y: hand[3].y + 0.015, z: hand[3].z }
  return hand
}

const config = { k: 3, minExamplesPerClass: 3, maxMeanDistance: 0.35, minClassMargin: 0.01, orientationWeight: 0.12 }

test('landmark KNN requires multiple examples for at least two classes and rejects unknowns', () => {
  const incomplete = buildLandmarkKnnModel([
    ...[0, 1, 2].map((i) => ({ classId: 'open', landmarks: openHand(i) })),
  ], config)
  assert.equal(incomplete.ready, false)
  assert.equal(classifyLandmarkKnn(extractLandmarkFeatures(openHand()), incomplete, config), null)

  const examples = [
    ...[0, 1, 2, 3].map((i) => ({ classId: 'open', landmarks: openHand(i) })),
    ...[0, 1, 2, 3].map((i) => ({ classId: 'fist', landmarks: fistHand(i) })),
  ]
  const model = buildLandmarkKnnModel(examples, config)
  assert.equal(model.ready, true)
  assert.equal(classifyLandmarkKnn(extractLandmarkFeatures(openHand(0.5)), model, config)?.classId, 'open')
  assert.equal(classifyLandmarkKnn(extractLandmarkFeatures(fistHand(0.5)), model, config)?.classId, 'fist')
  assert.equal(classifyLandmarkKnn(extractLandmarkFeatures(Array.from({ length: 21 }, (_, i) => ({ x: 3.5, y: i * 0.2, z: 0 }))), model, config), null)
})

test('KNN rejects equally plausible classes rather than forcing a label', () => {
  const open = openHand()
  const fist = fistHand()
  const ambiguous = open.map((point, i) => ({
    x: (point.x + fist[i].x) / 2,
    y: (point.y + fist[i].y) / 2,
    z: (point.z + fist[i].z) / 2,
  }))
  const model = buildLandmarkKnnModel([
    ...[0, 1, 2].map((i) => ({ classId: 'open', landmarks: openHand(i) })),
    ...[0, 1, 2].map((i) => ({ classId: 'fist', landmarks: fistHand(i) })),
  ], config)
  assert.equal(classifyLandmarkKnn(extractLandmarkFeatures(ambiguous), model, { ...config, minClassMargin: 0.06 }), null)
})

test('stability gate confirms only after frame and duration thresholds', () => {
  const gate = new RecognitionStabilityGate()
  let state
  for (let frame = 0; frame < 6; frame += 1) state = gate.observe('hello', frame * 40)
  assert.equal(state.accepted, true)
  assert.equal(state.status, 'recognized')
})

test('held gesture is suppressed; unmatched frames rearm; hand loss eventually rearms', () => {
  const gate = new RecognitionStabilityGate()
  for (let frame = 0; frame < 6; frame += 1) gate.observe('hello', frame * 40)
  for (let frame = 6; frame < 14; frame += 1) {
    assert.equal(gate.observe('hello', frame * 40).accepted, false)
  }
  for (let frame = 0; frame < 4; frame += 1) gate.unknownPose()
  let accepted = false
  for (let frame = 14; frame < 20; frame += 1) accepted ||= gate.observe('hello', frame * 40).accepted
  assert.equal(accepted, true)

  for (let frame = 0; frame < 12; frame += 1) gate.missingHand()
  accepted = false
  for (let frame = 30; frame < 36; frame += 1) accepted ||= gate.observe('hello', frame * 40).accepted
  assert.equal(accepted, true)
})

test('brief hand loss preserves a candidate, prolonged loss resets it and reports looking after grace', () => {
  const gate = new RecognitionStabilityGate()
  gate.observe('point', 0)
  gate.observe('point', 40)
  assert.equal(gate.missingHand().status, null)
  assert.equal(gate.missingHand().status, 'looking')
  for (let i = 0; i < 4; i += 1) gate.missingHand()
  let state
  for (let i = 0; i < 6; i += 1) state = gate.observe('point', 300 + i * 40)
  assert.equal(state.accepted, true)
})

test('candidate restarts after a large frame gap and new gesture waits through cooldown', () => {
  const gate = new RecognitionStabilityGate()
  gate.observe('hello', 0)
  gate.observe('hello', 40)
  let state = gate.observe('hello', 1300)
  assert.equal(state.accepted, false)
  for (let i = 1; i < 6; i += 1) state = gate.observe('hello', 1300 + i * 40)
  assert.equal(state.accepted, true)

  state = gate.observe('point', 1500)
  assert.equal(state.accepted, false)
  for (let i = 1; i < 8; i += 1) state = gate.observe('point', 1500 + i * 40)
  assert.equal(state.accepted, true)
})
