/**
 * Landmark preprocessing for the trained ASL fingerspelling model.
 *
 * This MUST stay byte-for-byte compatible with `normalise_landmarks()` in
 * ml/train.py — the model was trained on exactly this transform, so any drift
 * here degrades accuracy. The transform makes a hand shape invariant to:
 *   - where the hand is in the frame      (translate wrist to origin)
 *   - how close it is to the camera       (scale by palm size)
 *   - how the hand is rotated in-plane    (rotate by the wrist→middle-MCP angle)
 */

const LANDMARK_COUNT = 21
const MIN_PALM_SCALE = 1e-6
const CLIP = 4

function median(values) {
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

/**
 * Convert MediaPipe hand landmarks (21 × {x,y,z}) into the flat feature vector
 * the model expects. Returns null when the landmarks are unusable.
 */
export function normaliseAslLandmarks(landmarks, { useZ = false } = {}) {
  if (!Array.isArray(landmarks) || landmarks.length < LANDMARK_COUNT) return null
  const pts = landmarks.slice(0, LANDMARK_COUNT).map((point) => ({
    x: point.x,
    y: point.y,
    z: point.z == null ? 0 : point.z,
  }))
  if (pts.some((point) => ![point.x, point.y, point.z].every(Number.isFinite))) return null

  const wrist = pts[0]
  const centered = pts.map((point) => ({ x: point.x - wrist.x, y: point.y - wrist.y, z: point.z - wrist.z }))

  const palmDistances = [5, 9, 13, 17].map((index) =>
    Math.hypot(centered[index].x, centered[index].y, centered[index].z))
  const palmScale = median(palmDistances)
  if (!Number.isFinite(palmScale) || palmScale < MIN_PALM_SCALE) return null

  const axis = centered[9]
  const angle = Math.atan2(axis.x, axis.y)
  const cosine = Math.cos(angle)
  const sine = Math.sin(angle)

  const coordinates = []
  for (const point of centered) {
    const x = (cosine * point.x - sine * point.y) / palmScale
    const y = (sine * point.x + cosine * point.y) / palmScale
    coordinates.push(Math.max(-CLIP, Math.min(CLIP, x)))
    coordinates.push(Math.max(-CLIP, Math.min(CLIP, y)))
    if (useZ) coordinates.push(Math.max(-CLIP, Math.min(CLIP, point.z / palmScale)))
  }
  return coordinates
}
