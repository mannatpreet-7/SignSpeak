import { ISL_CATEGORIES } from './islVocabulary.js'

export const RECORDING_SCHEMA_VERSION = 1
export const MAX_RECORDING_DURATION_MS = 120_000
export const MAX_RECORDING_FRAMES = 15_000
export const MAX_IMPORT_BYTES = 30 * 1024 * 1024
export const MAX_IMPORT_RECORDINGS = 300

const CATEGORY_IDS = new Set(ISL_CATEGORIES.map((category) => category.id))

export function createRecordingId() {
  if (globalThis.crypto?.randomUUID) return `dgs-${globalThis.crypto.randomUUID()}`
  return `dgs-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
}

function isString(value, maxLength, { required = false } = {}) {
  return typeof value === 'string' && value.length <= maxLength && (!required || value.trim().length > 0)
}

function validateFrame(frame, previousTime) {
  if (!frame || typeof frame !== 'object' || !Number.isFinite(frame.t) || frame.t < 0) return false
  if (frame.t < previousTime || !Array.isArray(frame.landmarks) || frame.landmarks.length !== 21) return false
  return frame.landmarks.every((point) => point &&
    Number.isFinite(point.x) && Math.abs(point.x) <= 10 &&
    Number.isFinite(point.y) && Math.abs(point.y) <= 10 &&
    Number.isFinite(point.z) && Math.abs(point.z) <= 10)
}

/** Validate and whitelist one imported recording. Imported labels remain user-supplied and unverified. */
export function validateRecording(recording) {
  if (!recording || typeof recording !== 'object' || Array.isArray(recording)) {
    return { ok: false, error: 'A recording must be a JSON object.' }
  }
  if (!isString(recording.id, 140, { required: true })) return { ok: false, error: 'Recording ID is missing or too long.' }
  if (!isString(recording.name, 120, { required: true })) return { ok: false, error: 'Gesture name is required (maximum 120 characters).' }
  if (!isString(recording.englishMeaning, 240, { required: true })) return { ok: false, error: 'English meaning is required (maximum 240 characters).' }
  if (recording.hindiMeaning != null && !isString(recording.hindiMeaning, 240)) return { ok: false, error: 'Hindi meaning must be text (maximum 240 characters).' }
  if (!CATEGORY_IDS.has(recording.categoryId)) return { ok: false, error: 'Recording category is missing or unknown.' }
  if (recording.notes != null && !isString(recording.notes, 2000)) return { ok: false, error: 'Notes must be text (maximum 2,000 characters).' }
  if (!Number.isFinite(recording.durationMs) || recording.durationMs <= 0 || recording.durationMs > MAX_RECORDING_DURATION_MS) {
    return { ok: false, error: `Recording duration must be greater than zero and no more than ${MAX_RECORDING_DURATION_MS / 1000} seconds.` }
  }
  if (!Array.isArray(recording.frames) || recording.frames.length === 0 || recording.frames.length > MAX_RECORDING_FRAMES) {
    return { ok: false, error: `A recording needs 1–${MAX_RECORDING_FRAMES} landmark frames.` }
  }
  let previousTime = -1
  for (const frame of recording.frames) {
    if (!validateFrame(frame, previousTime)) return { ok: false, error: 'Frame timestamps or 21-point landmark coordinates are invalid.' }
    previousTime = frame.t
  }
  if (previousTime > recording.durationMs + 100) return { ok: false, error: 'A frame timestamp exceeds the recording duration.' }
  const createdAt = Number.isFinite(recording.createdAt) ? recording.createdAt : Date.now()

  return {
    ok: true,
    recording: {
      id: recording.id.trim(),
      name: recording.name.trim(),
      englishMeaning: recording.englishMeaning.trim(),
      hindiMeaning: typeof recording.hindiMeaning === 'string' ? recording.hindiMeaning.trim() : '',
      categoryId: recording.categoryId,
      notes: typeof recording.notes === 'string' ? recording.notes.trim() : '',
      createdAt,
      durationMs: recording.durationMs,
      frameCount: recording.frames.length,
      frames: recording.frames.map((frame) => ({
        t: frame.t,
        landmarks: frame.landmarks.map(({ x, y, z }) => ({ x, y, z })),
      })),
      labelStatus: 'user-entered-unverified',
      schemaVersion: RECORDING_SCHEMA_VERSION,
    },
  }
}

export function validateRecordingExport(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { ok: false, error: 'Import must be a SignSpeak JSON export object.' }
  }
  if (value.schemaVersion !== RECORDING_SCHEMA_VERSION || !Array.isArray(value.recordings)) {
    return { ok: false, error: `Unsupported export format. Expected schema version ${RECORDING_SCHEMA_VERSION}.` }
  }
  if (value.recordings.length > MAX_IMPORT_RECORDINGS) {
    return { ok: false, error: `Import is limited to ${MAX_IMPORT_RECORDINGS} recordings at a time.` }
  }
  const valid = []
  for (let index = 0; index < value.recordings.length; index += 1) {
    const result = validateRecording(value.recordings[index])
    if (!result.ok) return { ok: false, error: `Recording ${index + 1}: ${result.error}` }
    valid.push(result.recording)
  }
  return { ok: true, recordings: valid }
}
