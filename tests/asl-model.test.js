import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

import { parseModel, scoreAslFeature } from '../src/data/aslModel.js'
import { normaliseAslLandmarks } from '../src/data/aslLandmarks.js'

const here = dirname(fileURLToPath(import.meta.url))
const modelPath = join(here, '..', 'public', 'models', 'asl-fingerspelling.json')
const fixturePath = join(here, '..', 'ml', 'artifacts', 'fixture.json')

const haveModel = existsSync(modelPath)
const haveFixture = existsSync(fixturePath)

test('ships a valid browsable ASL model with 26 letter classes', { skip: !haveModel }, () => {
  const model = parseModel(JSON.parse(readFileSync(modelPath, 'utf8')))
  assert.equal(model.classes.length, 26)
  assert.equal(model.featureLength, 42)
  assert.equal(model.mean.length, 42)
  assert.equal(model.std.length, 42)
  assert.ok(model.layers.length >= 2)
})

test('landmark normalisation is invariant to translation, scale and rotation', () => {
  const base = Array.from({ length: 21 }, (_, i) => ({ x: 0.1 + i * 0.01, y: 0.2 + (i % 5) * 0.03, z: (i % 3) * 0.02 }))
  const reference = normaliseAslLandmarks(base)
  assert.equal(reference.length, 42)

  const moved = base.map((p) => ({ x: p.x + 0.4, y: p.y - 0.25, z: p.z }))
  const scaled = base.map((p) => ({ x: 0.4 + p.x * 1.7, y: -0.1 + p.y * 1.7, z: p.z * 1.7 }))
  const angle = 0.6
  const rotated = base.map((p) => ({
    x: p.x * Math.cos(angle) - p.y * Math.sin(angle),
    y: p.x * Math.sin(angle) + p.y * Math.cos(angle),
    z: p.z,
  }))

  const close = (a, b) => a.every((value, i) => Math.abs(value - b[i]) < 1e-6)
  assert.ok(close(normaliseAslLandmarks(moved), reference), 'translation invariance')
  assert.ok(close(normaliseAslLandmarks(scaled), reference), 'scale invariance')
  assert.ok(close(normaliseAslLandmarks(rotated), reference), 'rotation invariance')
})

test('browser forward pass reproduces scikit-learn output', { skip: !haveModel || !haveFixture }, () => {
  const model = parseModel(JSON.parse(readFileSync(modelPath, 'utf8')))
  const { samples } = JSON.parse(readFileSync(fixturePath, 'utf8'))
  assert.ok(samples.length > 0)

  for (const sample of samples) {
    const feature = normaliseAslLandmarks(sample.landmarks, { useZ: model.useZ })
    sample.feature.forEach((expected, i) => {
      assert.ok(Math.abs(feature[i] - expected) < 1e-4, `feature[${i}] parity for ${sample.source} (${sample.label})`)
    })
    const prediction = scoreAslFeature(feature, model)
    const total = prediction.ranked.reduce((sum, item) => sum + item.confidence, 0)
    assert.ok(Math.abs(total - 1) < 1e-3, 'softmax probabilities sum to one')
    sample.expectedTop.forEach(([letter, probability], i) => {
      assert.equal(prediction.ranked[i].letter, letter, `rank ${i} for ${sample.source} (${sample.label})`)
      assert.ok(Math.abs(prediction.ranked[i].confidence - probability) < 2e-2, `probability parity at rank ${i}`)
    })
  }
})
