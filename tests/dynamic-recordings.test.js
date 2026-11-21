import test from 'node:test'
import assert from 'node:assert/strict'
import { validateRecording, validateRecordingExport } from '../src/data/dynamicRecordings.js'

const points = () => Array.from({ length: 21 }, (_, index) => ({ x: 0.2 + index * 0.01, y: 0.4, z: 0 }))
const validRecording = () => ({
  id: 'test-recording-1',
  name: 'Sample movement',
  englishMeaning: 'A user-entered label',
  hindiMeaning: '',
  categoryId: 'greetings',
  notes: '',
  createdAt: 1_700_000_000_000,
  durationMs: 100,
  frameCount: 2,
  frames: [{ t: 0, landmarks: points() }, { t: 50, landmarks: points() }],
  labelStatus: 'verified',
  internalExtra: 'must not be retained',
})

test('validates and whitelists a 21-point user-labelled recording', () => {
  const result = validateRecording(validRecording())
  assert.equal(result.ok, true)
  assert.equal(result.recording.frames.length, 2)
  assert.equal(result.recording.frames[0].landmarks.length, 21)
  assert.equal(result.recording.labelStatus, 'user-entered-unverified')
  assert.equal('internalExtra' in result.recording, false)
})

test('rejects empty or non-21-point sequences', () => {
  const sample = validRecording()
  sample.frames[0].landmarks.pop()
  assert.equal(validateRecording(sample).ok, false)
  sample.frames = []
  assert.equal(validateRecording(sample).ok, false)
})

test('rejects decreasing frame timestamps', () => {
  const sample = validRecording()
  sample.frames[1].t = -1
  assert.equal(validateRecording(sample).ok, false)
})

test('rejects invalid category and coordinates', () => {
  const invalidCategory = validRecording()
  invalidCategory.categoryId = 'unknown-category'
  assert.equal(validateRecording(invalidCategory).ok, false)
  const invalidCoordinate = validRecording()
  invalidCoordinate.frames[0].landmarks[0].x = Infinity
  assert.equal(validateRecording(invalidCoordinate).ok, false)
})

test('validates schema version and exported recordings', () => {
  const sample = validRecording()
  const result = validateRecordingExport({ schemaVersion: 1, recordings: [sample] })
  assert.equal(result.ok, true)
  assert.equal(result.recordings.length, 1)
  assert.equal(validateRecordingExport({ schemaVersion: 77, recordings: [] }).ok, false)
})
