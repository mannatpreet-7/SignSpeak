import { extractLandmarkFeatures } from './landmarkFeatures.js'

export const LANDMARK_KNN_CONFIG = Object.freeze({
  k: 3,
  minExamplesPerClass: 3,
  maxMeanDistance: 0.28,
  minClassMargin: 0.025,
  orientationWeight: 0.12,
  shadowMode: true,
})

// Deliberately empty: do not ship synthetic or guessed gesture examples as training data.
// Populate only with consented, reviewed landmark captures and stable class IDs.
export const LANDMARK_KNN_EXAMPLES = Object.freeze([])

function validFeature(feature) {
  return feature && feature.schemaVersion === 1 && Array.isArray(feature.vector) &&
    feature.vector.length > 0 && feature.vector.every(Number.isFinite) &&
    Array.isArray(feature.palmNormal) && feature.palmNormal.length === 3 &&
    feature.palmNormal.every(Number.isFinite)
}

function distance(a, b, config) {
  if (!validFeature(a) || !validFeature(b) || a.vector.length !== b.vector.length) return Infinity
  let sum = 0
  for (let i = 0; i < a.vector.length; i += 1) {
    const delta = a.vector[i] - b.vector[i]
    sum += delta * delta
  }
  const poseDistance = Math.sqrt(sum / a.vector.length)
  const normalDistance = Math.hypot(
    a.palmNormal[0] - b.palmNormal[0],
    a.palmNormal[1] - b.palmNormal[1],
    a.palmNormal[2] - b.palmNormal[2],
  ) / 2
  return poseDistance + config.orientationWeight * normalDistance
}

/** Build a versioned model from labelled landmark captures; malformed rows are discarded. */
export function buildLandmarkKnnModel(labelledExamples, config = LANDMARK_KNN_CONFIG) {
  const examples = (Array.isArray(labelledExamples) ? labelledExamples : []).flatMap((example) => {
    if (!example || typeof example.classId !== 'string' || !example.classId.trim()) return []
    const features = example.features || extractLandmarkFeatures(example.landmarks)
    if (!validFeature(features)) return []
    return [{ classId: example.classId.trim(), features }]
  })
  const counts = new Map()
  for (const example of examples) counts.set(example.classId, (counts.get(example.classId) || 0) + 1)
  const ready = counts.size >= 2 && [...counts.values()].every((count) => count >= config.minExamplesPerClass)
  return {
    schemaVersion: 1,
    examples,
    counts: Object.fromEntries(counts),
    ready,
    reason: ready ? 'model-ready-for-shadow-evaluation' : 'insufficient-reviewed-examples',
  }
}

/**
 * k-NN with a distance and best-vs-runner-up margin reject option.
 * Distances/margins are geometric scores, not probabilities.
 */
export function classifyLandmarkKnn(feature, model, config = LANDMARK_KNN_CONFIG) {
  if (!validFeature(feature) || !model?.ready || !Array.isArray(model.examples)) return null
  const allNeighbors = model.examples
    .map((example) => ({ classId: example.classId, distance: distance(feature, example.features, config) }))
    .filter((neighbor) => Number.isFinite(neighbor.distance))
    .sort((a, b) => a.distance - b.distance)
  if (!allNeighbors.length) return null

  const k = Math.max(1, config.k)
  const votes = new Map()
  allNeighbors.slice(0, k).forEach(({ classId, distance: matchDistance }) => {
    const vote = votes.get(classId) || { count: 0 }
    vote.count += 1
    votes.set(classId, vote)
  })
  const classDistances = new Map()
  allNeighbors.forEach(({ classId, distance: matchDistance }) => {
    const values = classDistances.get(classId) || []
    if (values.length < k) values.push(matchDistance)
    classDistances.set(classId, values)
  })
  const ranking = [...classDistances.entries()]
    .map(([classId, values]) => ({
      classId,
      count: votes.get(classId)?.count || 0,
      meanDistance: values.reduce((sum, value) => sum + value, 0) / values.length,
    }))
    .sort((a, b) => b.count - a.count || a.meanDistance - b.meanDistance)
  const best = ranking[0]
  const runnerUp = ranking[1]
  // Requiring a second class avoids forced matches from an incomplete one-class model.
  if (!best || !runnerUp) return null
  const margin = runnerUp.meanDistance - best.meanDistance
  if (best.meanDistance > config.maxMeanDistance || margin < config.minClassMargin) return null
  return {
    classId: best.classId,
    distance: best.meanDistance,
    margin,
    quality: 'clear-geometric-neighbor-match',
  }
}

export const LANDMARK_KNN_MODEL = buildLandmarkKnnModel(LANDMARK_KNN_EXAMPLES)
