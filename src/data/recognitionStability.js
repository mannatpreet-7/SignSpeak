export const RECOGNITION_STABILITY_CONFIG = Object.freeze({
  requiredFrames: 6,
  minDurationMs: 180,
  maxFrameGapMs: 1200,
  cooldownMs: 250,
  rearmUnmatchedFrames: 4,
  rearmHandLossFrames: 12,
  handLossUiGraceFrames: 2,
  toleratedMissingFrames: 2,
})

export class RecognitionStabilityGate {
  constructor(config = RECOGNITION_STABILITY_CONFIG) {
    this.config = { ...RECOGNITION_STABILITY_CONFIG, ...config }
    this.reset()
  }

  reset() {
    this.candidateId = null
    this.candidateFrames = 0
    this.candidateStartedAt = 0
    this.candidateLastAt = 0
    this.candidateMisses = 0
    this.absentFrames = 0
    this.unmatchedFrames = 0
    this.emittedId = null
    this.lastAcceptedAt = Number.NEGATIVE_INFINITY
  }

  resetCandidate() {
    this.candidateId = null
    this.candidateFrames = 0
    this.candidateStartedAt = 0
    this.candidateLastAt = 0
    this.candidateMisses = 0
  }

  pause() {
    this.resetCandidate()
    this.unmatchedFrames = 0
  }

  lowConfidence() {
    this.resetCandidate()
    this.unmatchedFrames = 0
    this.absentFrames = 0
    return { status: 'low-confidence', accepted: false }
  }

  unknownPose() {
    this.resetCandidate()
    this.absentFrames = 0
    this.unmatchedFrames += 1
    if (this.unmatchedFrames >= this.config.rearmUnmatchedFrames) this.emittedId = null
    return { status: 'hand-detected', accepted: false }
  }

  missingHand() {
    this.absentFrames += 1
    this.unmatchedFrames = 0
    if (this.candidateId && this.candidateMisses < this.config.toleratedMissingFrames) {
      this.candidateMisses += 1
    } else if (this.candidateId) {
      this.resetCandidate()
    }
    if (this.absentFrames >= this.config.rearmHandLossFrames) this.emittedId = null
    return {
      status: this.absentFrames >= this.config.handLossUiGraceFrames ? 'looking' : null,
      handPresent: this.absentFrames < this.config.handLossUiGraceFrames,
      accepted: false,
    }
  }

  observe(classId, now) {
    if (!classId || !Number.isFinite(now)) return this.unknownPose()
    this.absentFrames = 0
    this.unmatchedFrames = 0
    if (this.candidateId === classId && this.candidateMisses <= this.config.toleratedMissingFrames &&
        now - this.candidateLastAt <= this.config.maxFrameGapMs) {
      this.candidateFrames += 1
    } else {
      this.candidateId = classId
      this.candidateFrames = 1
      this.candidateStartedAt = now
    }
    this.candidateMisses = 0
    this.candidateLastAt = now

    const stable = this.candidateFrames >= this.config.requiredFrames &&
      now - this.candidateStartedAt >= this.config.minDurationMs
    if (!stable) return { status: 'recognizing', accepted: false }
    if (this.emittedId === classId) return { status: 'recognized', accepted: false, duplicate: true }
    if (now - this.lastAcceptedAt < this.config.cooldownMs) return { status: 'recognizing', accepted: false }

    this.emittedId = classId
    this.lastAcceptedAt = now
    return { status: 'recognized', accepted: true }
  }
}
