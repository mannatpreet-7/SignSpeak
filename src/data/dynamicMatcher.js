/*
 * Personal matching experiment. This compares user-labelled sequences locally;
 * it is not an ISL translator and never changes the fixed static recognizer.
 */
export const DYNAMIC_MATCHER_VERSION = 1
export const MIN_MATCHER_SAMPLES_PER_LABEL = 3
export const MIN_MATCHER_LABELS = 2
export const MIN_MATCHER_LOO_SCORE = 0.8
export const MAX_MATCHER_RECORDINGS = 60
const RESAMPLE_STEPS = 16
const LANDMARK_COUNT = 21
const EPSILON = 1e-6

export function labelKey(recording) {
  const meaning = String(recording?.englishMeaning || '').trim().toLocaleLowerCase()
  return `${String(recording?.categoryId || '').trim()}::${meaning}`
}

function distance3(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
}

function interpolatePoint(a, b, amount) {
  return {
    x: a.x + (b.x - a.x) * amount,
    y: a.y + (b.y - a.y) * amount,
    z: a.z + (b.z - a.z) * amount,
  }
}

function sequenceFeatures(frames) {
  if (!Array.isArray(frames) || frames.length < 2) return null
  const sampled = []
  for (let step = 0; step < RESAMPLE_STEPS; step += 1) {
    const position = (step / (RESAMPLE_STEPS - 1)) * (frames.length - 1)
    const leftIndex = Math.floor(position)
    const rightIndex = Math.min(frames.length - 1, leftIndex + 1)
    const amount = position - leftIndex
    const left = frames[leftIndex]?.landmarks
    const right = frames[rightIndex]?.landmarks
    if (!Array.isArray(left) || !Array.isArray(right) || left.length !== LANDMARK_COUNT || right.length !== LANDMARK_COUNT) return null
    sampled.push(left.map((point, index) => interpolatePoint(point, right[index], amount)))
  }
  const palmScale = sampled.reduce((sum, points) => sum + distance3(points[0], points[9]), 0) / sampled.length
  if (!Number.isFinite(palmScale) || palmScale < EPSILON) return null
  const scale = Math.max(palmScale, EPSILON)
  const startWrist = sampled[0][0]
  const output = []
  for (const points of sampled) {
    const wrist = points[0]
    // Keep normalized hand shape and the wrist path: global motion can be meaningful.
    output.push((wrist.x - startWrist.x) / scale, (wrist.y - startWrist.y) / scale)
    for (const point of points) {
      output.push((point.x - wrist.x) / scale, (point.y - wrist.y) / scale, (point.z - wrist.z) / scale)
    }
  }
  return output.every(Number.isFinite) ? output : null
}

function makeRows(recordings) {
  return (Array.isArray(recordings) ? recordings : [])
    .filter((recording) => recording && labelKey(recording))
    .slice(0, MAX_MATCHER_RECORDINGS)
    .map((recording) => ({ recording, key: labelKey(recording), features: sequenceFeatures(recording.frames) }))
    .filter((row) => row.features)
}

function euclideanMean(a, b) {
  let sum = 0
  for (let index = 0; index < a.length; index += 1) {
    const delta = a[index] - b[index]
    sum += delta * delta
  }
  return Math.sqrt(sum / a.length)
}

function nearest(rows, query, excludedIndex = -1) {
  return rows
    .map((row, index) => ({ ...row, index, distance: euclideanMean(row.features, query) }))
    .filter((row) => row.index !== excludedIndex)
    .sort((a, b) => a.distance - b.distance)
}

function matchDistanceLimit(rows) {
  const withinLabelDistances = rows.flatMap((row, index) => {
    const sameLabel = rows
      .map((candidate, candidateIndex) => ({ candidate, candidateIndex }))
      .filter(({ candidate, candidateIndex }) => candidate.key === row.key && candidateIndex !== index)
      .map(({ candidate }) => euclideanMean(row.features, candidate.features))
      .sort((a, b) => a - b)
    return sameLabel.length ? [sameLabel[0]] : []
  }).sort((a, b) => a - b)
  if (!withinLabelDistances.length) return 0.08
  const middle = Math.floor(withinLabelDistances.length / 2)
  const median = withinLabelDistances.length % 2
    ? withinLabelDistances[middle]
    : (withinLabelDistances[middle - 1] + withinLabelDistances[middle]) / 2
  return Math.max(0.08, median * 2.5 + 0.02)
}

/** Readiness is a within-sample leave-one-out check, not real-world accuracy. */
export function evaluatePersonalMatcher(recordings) {
  const rows = makeRows(recordings)
  const groups = new Map()
  for (const row of rows) groups.set(row.key, (groups.get(row.key) || 0) + 1)
  const counts = [...groups.entries()].map(([key, count]) => ({ key, count }))
  const hasEnoughLabels = counts.length >= MIN_MATCHER_LABELS
  const hasEnoughExamples = counts.length > 0 && counts.every(({ count }) => count >= MIN_MATCHER_SAMPLES_PER_LABEL)
  let looScore = null
  if (hasEnoughLabels && hasEnoughExamples) {
    let matches = 0
    for (let index = 0; index < rows.length; index += 1) {
      if (nearest(rows, rows[index].features, index)[0]?.key === rows[index].key) matches += 1
    }
    looScore = matches / rows.length
  }
  const ready = hasEnoughLabels && hasEnoughExamples && looScore >= MIN_MATCHER_LOO_SCORE
  let reason = ''
  if (!rows.length) reason = 'Save labelled recordings to begin.'
  else if (!hasEnoughLabels) reason = `Add at least ${MIN_MATCHER_LABELS} different user-entered labels.`
  else if (!hasEnoughExamples) reason = `Save at least ${MIN_MATCHER_SAMPLES_PER_LABEL} recordings for every label.`
  else if (looScore < MIN_MATCHER_LOO_SCORE) reason = 'These samples overlap too much in the internal separability check. Record clearer, more consistent examples.'
  else reason = 'Sample set passed the internal separability check. Try a new take; results remain experimental.'
  return {
    ready,
    reason,
    labelCount: counts.length,
    sampleCount: rows.length,
    counts,
    looScore,
    matcherVersion: DYNAMIC_MATCHER_VERSION,
    capped: Array.isArray(recordings) && recordings.length > MAX_MATCHER_RECORDINGS,
  }
}

/** Return the nearest user-supplied label from the saved local examples. */
export function classifyPersonalSequence(frames, recordings) {
  if (!evaluatePersonalMatcher(recordings).ready) return null
  const rows = makeRows(recordings)
  const query = sequenceFeatures(frames)
  if (!query || rows.length < MIN_MATCHER_LABELS * MIN_MATCHER_SAMPLES_PER_LABEL) return null
  const ordered = nearest(rows, query)
  if (!ordered.length || ordered[0].distance > matchDistanceLimit(rows)) return null
  const neighbors = ordered.slice(0, 3)
  const votes = new Map()
  for (const item of neighbors) {
    const vote = votes.get(item.key) || { count: 0, distance: 0, recording: item.recording }
    vote.count += 1
    vote.distance += item.distance
    votes.set(item.key, vote)
  }
  const [key, winner] = [...votes.entries()].sort((a, b) => b[1].count - a[1].count || a[1].distance - b[1].distance)[0]
  return {
    labelKey: key,
    label: winner.recording.englishMeaning,
    categoryId: winner.recording.categoryId,
    neighbors: neighbors.map(({ distance, recording }) => ({ distance, englishMeaning: recording.englishMeaning })),
    matcherVersion: DYNAMIC_MATCHER_VERSION,
    status: 'closest-saved-example-unverified',
  }
}
