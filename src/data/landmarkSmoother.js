export const LANDMARK_SMOOTHER_CONFIG = Object.freeze({
  minCutoff: 1.2,
  beta: 0.03,
  derivativeCutoff: 1.0,
  maxGapMs: 250,
})

function alpha(cutoff, dtSeconds) {
  const tau = 1 / (2 * Math.PI * cutoff)
  return 1 / (1 + tau / dtSeconds)
}

/** One Euro low-pass filter applied independently to each landmark coordinate. */
export class OneEuroLandmarkSmoother {
  constructor(config = LANDMARK_SMOOTHER_CONFIG) {
    this.config = { ...LANDMARK_SMOOTHER_CONFIG, ...config }
    this.reset()
  }

  reset() {
    this.previousTimestamp = null
    this.previousRaw = null
    this.filtered = null
    this.filteredDerivative = null
  }

  filter(landmarks, timestampMs) {
    if (!Array.isArray(landmarks) || !Number.isFinite(timestampMs)) {
      this.reset()
      return null
    }
    const points = landmarks.slice(0, 21).map(({ x, y, z = 0 }) => ({ x, y, z }))
    if (points.length !== 21 || points.some((point) => ![point.x, point.y, point.z].every(Number.isFinite))) {
      this.reset()
      return null
    }
    if (this.previousTimestamp == null || !this.previousRaw ||
        timestampMs <= this.previousTimestamp || timestampMs - this.previousTimestamp > this.config.maxGapMs) {
      this.previousTimestamp = timestampMs
      this.previousRaw = points
      this.filtered = points.map((point) => ({ ...point }))
      this.filteredDerivative = points.map(() => ({ x: 0, y: 0, z: 0 }))
      return this.filtered.map((point) => ({ ...point }))
    }

    const dt = Math.max((timestampMs - this.previousTimestamp) / 1000, 1 / 240)
    const nextRaw = points
    const nextFiltered = []
    const nextDerivative = []
    const coordinates = ['x', 'y', 'z']
    for (let index = 0; index < 21; index += 1) {
      const point = {}
      const derivative = {}
      for (const coordinate of coordinates) {
        const rawDerivative = (nextRaw[index][coordinate] - this.previousRaw[index][coordinate]) / dt
        const derivativeAlpha = alpha(this.config.derivativeCutoff, dt)
        const smoothedDerivative = derivativeAlpha * rawDerivative + (1 - derivativeAlpha) * this.filteredDerivative[index][coordinate]
        const cutoff = this.config.minCutoff + this.config.beta * Math.abs(smoothedDerivative)
        const valueAlpha = alpha(cutoff, dt)
        point[coordinate] = valueAlpha * nextRaw[index][coordinate] + (1 - valueAlpha) * this.filtered[index][coordinate]
        derivative[coordinate] = smoothedDerivative
      }
      nextFiltered.push(point)
      nextDerivative.push(derivative)
    }
    this.previousTimestamp = timestampMs
    this.previousRaw = nextRaw
    this.filtered = nextFiltered
    this.filteredDerivative = nextDerivative
    return nextFiltered.map((point) => ({ ...point }))
  }
}
