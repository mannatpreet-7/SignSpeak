import { isValidHandLandmarks, jointAngleDegrees } from './landmarkFeatures.js'
import { matchSignPattern } from './signLibrary.js'

const EXTENDED_ANGLE = 145
const DECISIVE_MARGIN = 8

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y, (a.z || 0) - (b.z || 0))
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

/**
 * Per-finger extension booleans from joint angles. Also returns the raw angles
 * so the caller can judge how decisive the shape is (a proxy for confidence).
 */
export function fingerStates(landmarks) {
  const angles = {
    index: jointAngleDegrees(landmarks[5], landmarks[6], landmarks[8]),
    middle: jointAngleDegrees(landmarks[9], landmarks[10], landmarks[12]),
    ring: jointAngleDegrees(landmarks[13], landmarks[14], landmarks[16]),
    pinky: jointAngleDegrees(landmarks[17], landmarks[18], landmarks[20]),
  }
  // Thumb extension blends the MCP and IP joint angles.
  const thumbMp = jointAngleDegrees(landmarks[1], landmarks[2], landmarks[4])
  const thumbIp = jointAngleDegrees(landmarks[2], landmarks[3], landmarks[4])
  const thumb = Number.isFinite(thumbMp) && Number.isFinite(thumbIp)
    ? Math.max(thumbMp, thumbIp)
    : NaN
  if (Object.values(angles).some((angle) => !Number.isFinite(angle)) || !Number.isFinite(thumb)) return null

  const states = {
    thumb: thumb > EXTENDED_ANGLE,
    index: angles.index > EXTENDED_ANGLE,
    middle: angles.middle > EXTENDED_ANGLE,
    ring: angles.ring > EXTENDED_ANGLE,
    pinky: angles.pinky > EXTENDED_ANGLE,
  }
  const allAngles = [thumb, angles.index, angles.middle, angles.ring, angles.pinky]
  const decisive = allAngles.every((angle) => Math.abs(angle - EXTENDED_ANGLE) >= DECISIVE_MARGIN)
  return { states, angles: allAngles, decisive }
}

function isOkRing(landmarks) {
  const palmScale = median([5, 9, 13, 17].map((index) => distance(landmarks[index], landmarks[0])))
  if (!Number.isFinite(palmScale) || palmScale <= 0) return false
  const ringGap = distance(landmarks[4], landmarks[8]) / palmScale
  return ringGap < 0.5
}

function thumbOrientation(landmarks) {
  const rise = landmarks[0].y - landmarks[4].y // positive => thumb tip above the wrist
  if (rise > 0.06) return 'up'
  if (rise < -0.06) return 'down'
  return null
}

/**
 * Classify a single-frame whole-hand sign.
 *
 * Returns { sign, quality } or null. `excludeLetterOverlap` restricts matching
 * to signs that can't be confused with a fingerspelled letter (used while
 * decoding a sentence).
 */
export function classifyWordSign(landmarks, { excludeLetterOverlap = false } = {}) {
  if (!isValidHandLandmarks(landmarks)) return null
  const info = fingerStates(landmarks)
  if (!info) return null
  const ok = isOkRing(landmarks) && info.states.middle && info.states.ring && info.states.pinky
  const sign = matchSignPattern(info.states, {
    orientation: thumbOrientation(landmarks),
    isOk: ok,
    excludeLetterOverlap,
  })
  if (!sign) return null
  return {
    sign,
    quality: info.decisive ? 'clear' : 'low',
    states: info.states,
  }
}
