import test from 'node:test'
import assert from 'node:assert/strict'
import { extractLandmarkFeatures, isValidHandLandmarks, transformLandmarks } from '../src/data/landmarkFeatures.js'
import { OneEuroLandmarkSmoother } from '../src/data/landmarkSmoother.js'

function sampleHand() {
  return [
    [0.50, 0.86, 0.00],
    [0.43, 0.75, 0.01], [0.36, 0.67, 0.02], [0.30, 0.60, 0.03], [0.24, 0.53, 0.04],
    [0.39, 0.57, 0.00], [0.37, 0.45, 0.01], [0.36, 0.33, 0.02], [0.35, 0.21, 0.03],
    [0.50, 0.54, 0.00], [0.50, 0.41, 0.01], [0.50, 0.28, 0.02], [0.50, 0.15, 0.03],
    [0.61, 0.57, 0.00], [0.63, 0.45, 0.01], [0.65, 0.33, 0.02], [0.67, 0.22, 0.03],
    [0.70, 0.62, 0.00], [0.73, 0.52, 0.01], [0.76, 0.42, 0.02], [0.79, 0.32, 0.03],
  ].map(([x, y, z]) => ({ x, y, z }))
}

function rmsDelta(a, b) {
  const differences = a.map((value, index) => (value - b[index]) ** 2)
  return Math.sqrt(differences.reduce((sum, value) => sum + value, 0) / differences.length)
}

test('extracts finite pose, angle, extension, fingertip-distance, orientation and position features', () => {
  const features = extractLandmarkFeatures(sampleHand())
  assert.ok(features)
  assert.equal(features.schemaVersion, 1)
  assert.equal(features.localLandmarks.length, 21)
  assert.equal(features.fingerAnglesDegrees.length, 14)
  assert.equal(features.fingerExtension.length, 5)
  assert.equal(features.fingertipDistances.length, 10)
  assert.equal(features.palmNormal.length, 3)
  assert.ok(features.vector.length > 90)
  assert.ok(features.vector.every(Number.isFinite))
})

test('features are stable under uniform scale and translation', () => {
  const source = extractLandmarkFeatures(sampleHand())
  const moved = extractLandmarkFeatures(transformLandmarks(sampleHand(), { scale: 0.52, translate: [0.21, -0.13, 0.08] }))
  assert.ok(source && moved)
  assert.ok(rmsDelta(source.vector, moved.vector) < 1e-8)
})

test('hand-frame shape features are invariant to in-plane rotation', () => {
  const source = extractLandmarkFeatures(sampleHand())
  const rotated = extractLandmarkFeatures(transformLandmarks(sampleHand(), { rotateZ: 37, scale: 0.8, translate: [0.3, -0.2, 0.05] }))
  assert.ok(source && rotated)
  assert.ok(rmsDelta(source.vector, rotated.vector) < 1e-8)
})

test('canonical hand-frame shape features align mirrored left/right landmarks', () => {
  const right = extractLandmarkFeatures(sampleHand())
  const left = extractLandmarkFeatures(transformLandmarks(sampleHand(), { mirrorX: true }))
  assert.ok(right && left)
  assert.ok(rmsDelta(right.vector, left.vector) < 1e-8)
  // Raw measured palm orientation remains available as separate context.
  assert.notDeepEqual(right.palmNormal, left.palmNormal)
})

test('invalid, missing and collapsed landmarks are rejected safely', () => {
  assert.equal(isValidHandLandmarks(sampleHand().slice(0, 20)), false)
  const withNaN = sampleHand()
  withNaN[8].x = Number.NaN
  assert.equal(extractLandmarkFeatures(withNaN), null)
  assert.equal(extractLandmarkFeatures(Array.from({ length: 21 }, () => ({ x: 0, y: 0, z: 0 }))), null)
})

test('One Euro smoothing reduces deterministic jitter and follows sustained movement', () => {
  const smoother = new OneEuroLandmarkSmoother()
  const base = sampleHand()
  const filtered = []
  const raw = []
  for (let frame = 0; frame < 60; frame += 1) {
    const noise = Math.sin(frame * 1.7) * 0.025
    const points = base.map((point) => ({ ...point, x: point.x + noise }))
    raw.push(points[0].x - base[0].x)
    filtered.push(smoother.filter(points, frame * (1000 / 30))[0].x - base[0].x)
  }
  const rawRms = Math.sqrt(raw.reduce((sum, value) => sum + value * value, 0) / raw.length)
  const filteredRms = Math.sqrt(filtered.reduce((sum, value) => sum + value * value, 0) / filtered.length)
  assert.ok(filteredRms < rawRms * 0.75)

  const step = base.map((point) => ({ ...point, x: point.x + 0.2 }))
  let last
  for (let i = 0; i < 15; i += 1) last = smoother.filter(step, 2000 + i * (1000 / 30))
  assert.ok(last[0].x > base[0].x + 0.16)
})
