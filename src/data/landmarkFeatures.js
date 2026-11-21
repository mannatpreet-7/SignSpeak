const LANDMARK_COUNT = 21
const MAX_ABSOLUTE_COORDINATE = 4
const MIN_PALM_SCALE = 1e-5
const EPSILON = 1e-9

function point3(point) {
  if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) return null
  const z = point.z == null ? 0 : point.z
  if (!Number.isFinite(z)) return null
  if (Math.max(Math.abs(point.x), Math.abs(point.y), Math.abs(z)) > MAX_ABSOLUTE_COORDINATE) return null
  return { x: point.x, y: point.y, z }
}

export function isValidHandLandmarks(landmarks) {
  if (!Array.isArray(landmarks) || landmarks.length < LANDMARK_COUNT) return false
  const points = landmarks.slice(0, LANDMARK_COUNT).map(point3)
  if (points.some((point) => !point)) return false
  const wrist = points[0]
  const palmDistances = [5, 9, 13, 17].map((index) => distance(points[index], wrist))
  return median(palmDistances) >= MIN_PALM_SCALE
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

function subtract(a, b) {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }
}

function dot(a, b) {
  return a.x * b.x + a.y * b.y + a.z * b.z
}

function cross(a, b) {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  }
}

function magnitude(point) {
  return Math.hypot(point.x, point.y, point.z)
}

function normalize(point) {
  const length = magnitude(point)
  if (!Number.isFinite(length) || length < EPSILON) return null
  return { x: point.x / length, y: point.y / length, z: point.z / length }
}

function distance(a, b) {
  return magnitude(subtract(a, b))
}

function project(point, axis) {
  return dot(point, axis)
}

export function jointAngleDegrees(a, joint, c) {
  const first = subtract(a, joint)
  const second = subtract(c, joint)
  const denominator = magnitude(first) * magnitude(second)
  if (!Number.isFinite(denominator) || denominator < EPSILON) return null
  const cosine = Math.max(-1, Math.min(1, dot(first, second) / denominator))
  return Math.acos(cosine) * (180 / Math.PI)
}

/**
 * Build a scale/translation-normalized hand representation. The palm frame is
 * oriented by the wrist, middle MCP and thumb side so left/right mirror images
 * share the same local pose coordinates. Camera-facing palm orientation and the
 * source wrist position are retained separately as optional context features.
 */
export function extractLandmarkFeatures(landmarks) {
  if (!isValidHandLandmarks(landmarks)) return null
  const points = landmarks.slice(0, LANDMARK_COUNT).map(point3)
  const wrist = points[0]
  const palmScale = median([5, 9, 13, 17].map((index) => distance(points[index], wrist)))
  if (!Number.isFinite(palmScale) || palmScale < MIN_PALM_SCALE) return null

  let longitudinal = normalize(subtract(points[9], wrist))
  if (!longitudinal) return null
  let across = subtract(points[17], points[5])
  across = subtract(across, {
    x: longitudinal.x * dot(across, longitudinal),
    y: longitudinal.y * dot(across, longitudinal),
    z: longitudinal.z * dot(across, longitudinal),
  })
  let xAxis = normalize(across)
  if (!xAxis) return null
  // Choose the sign from the thumb side rather than the camera's left/right view.
  if (dot(subtract(points[2], wrist), xAxis) < 0) {
    xAxis = { x: -xAxis.x, y: -xAxis.y, z: -xAxis.z }
  }
  const measuredNormal = normalize(cross(xAxis, longitudinal))
  if (!measuredNormal) return null
  // Landmark XYZ coordinates may be mirrored by the camera pipeline. Canonicalize
  // the local depth axis toward positive camera Z so left/right mirrored poses
  // share shape features, while preserving the measured normal as orientation context.
  const normalAxis = measuredNormal.z < 0
    ? { x: -measuredNormal.x, y: -measuredNormal.y, z: -measuredNormal.z }
    : measuredNormal

  const local = points.map((point) => {
    const relative = subtract(point, wrist)
    return [
      project(relative, xAxis) / palmScale,
      project(relative, longitudinal) / palmScale,
      project(relative, normalAxis) / palmScale,
    ]
  })
  const shape = local.flat()

  const angleTriples = [
    // Thumb MCP and IP; index, middle, ring and pinky MCP/PIP/DIP.
    [1, 2, 3], [2, 3, 4],
    [0, 5, 6], [5, 6, 7], [6, 7, 8],
    [0, 9, 10], [9, 10, 11], [10, 11, 12],
    [0, 13, 14], [13, 14, 15], [14, 15, 16],
    [0, 17, 18], [17, 18, 19], [18, 19, 20],
  ]
  const angles = angleTriples.map(([a, joint, c]) => jointAngleDegrees(points[a], points[joint], points[c]))
  if (angles.some((angle) => angle == null)) return null

  const tipIds = [4, 8, 12, 16, 20]
  const extensions = tipIds.map((tipId, fingerIndex) => {
    const mcpId = [2, 5, 9, 13, 17][fingerIndex]
    return distance(points[tipId], wrist) / Math.max(distance(points[mcpId], wrist), palmScale * 0.25)
  })
  const tipDistances = []
  for (let i = 0; i < tipIds.length; i += 1) {
    for (let j = i + 1; j < tipIds.length; j += 1) {
      tipDistances.push(distance(points[tipIds[i]], points[tipIds[j]]) / palmScale)
    }
  }

  const featureVector = [
    ...shape,
    ...angles.map((angle) => angle / 180),
    ...extensions,
    ...tipDistances,
  ]
  if (!featureVector.every(Number.isFinite)) return null

  return {
    schemaVersion: 1,
    vector: featureVector,
    localLandmarks: local,
    fingerAnglesDegrees: angles,
    fingerExtension: extensions,
    fingertipDistances: tipDistances,
    palmScale,
    palmNormal: [measuredNormal.x, measuredNormal.y, measuredNormal.z],
    wristPosition: [wrist.x, wrist.y, wrist.z],
  }
}

/** Normalize, uniformly scale, translate, then optionally mirror a hand fixture. */
export function transformLandmarks(landmarks, { scale = 1, translate = [0, 0, 0], mirrorX = false, rotateZ = 0 } = {}) {
  const radians = rotateZ * (Math.PI / 180)
  const cosine = Math.cos(radians)
  const sine = Math.sin(radians)
  return landmarks.map((point) => {
    const x = mirrorX ? -point.x : point.x
    return {
      x: (x * cosine - point.y * sine) * scale + translate[0],
      y: (x * sine + point.y * cosine) * scale + translate[1],
      z: point.z * scale + translate[2],
    }
  })
}
