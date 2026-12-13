import { useEffect, useRef, useState } from 'react'
import { GESTURES } from '../data/gestures.js'
import { isValidHandLandmarks, jointAngleDegrees } from '../data/landmarkFeatures.js'
import { LANDMARK_SMOOTHER_CONFIG, OneEuroLandmarkSmoother } from '../data/landmarkSmoother.js'
import { RECOGNITION_STABILITY_CONFIG, RecognitionStabilityGate } from '../data/recognitionStability.js'
import { loadAslModel, predictAslLetters } from '../data/aslModel.js'
import { ASL_ALPHABET_BY_LETTER } from '../data/aslAlphabet.js'
import { classifyWordSign } from '../data/wordSigns.js'

// MediaPipe assets live in public/mediapipe and must be resolved against the
// app's base path so they work both at "/" and on GitHub Pages ("/SignSpeak/").
function mediaPipePath() {
  return `${import.meta.env.BASE_URL}mediapipe/`
}
const REQUIRED_MP_ASSETS = [
  'hands.binarypb',
  'hands_solution_packed_assets.data',
  'hands_solution_packed_assets_loader.js',
  'hands_solution_wasm_bin.js',
  'hands_solution_wasm_bin.wasm',
  'hands_solution_simd_wasm_bin.js',
  'hands_solution_simd_wasm_bin.wasm',
  'hand_landmark_lite.tflite',
]
const EDGES = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20], [0, 17],
]
const TIP_IDS = new Set([4, 8, 12, 16, 20])
const GESTURE_TEXT = {
  hello: 'Hello',
  yes: 'Yes',
  peace: 'Peace',
  point: 'I need this',
  fist: 'I need help',
}

/** Minimum softmax probability before a letter is shown at all. */
export const LETTER_MIN_CONFIDENCE = 0.55
/** Minimum gap between the best and second-best letter before it counts as clear. */
export const LETTER_MIN_MARGIN = 0.12

/** Pause thresholds used to segment a continuously signed stream into words/sentences. */
export const SEGMENTATION = Object.freeze({
  wordPauseMs: 650,
  sentencePauseMs: 2000,
})

let handsLibraryPromise

function loadHandsLibrary() {
  if (window.Hands) return Promise.resolve(window.Hands)
  if (handsLibraryPromise) return handsLibraryPromise

  handsLibraryPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-mediapipe-hands]')
    const script = existing || document.createElement('script')
    const fail = () => {
      script.remove()
      reject(new Error('The local MediaPipe Hands script could not be loaded from /mediapipe/hands.js. Check that the app is being served from its project root.'))
    }
    script.dataset.mediapipeHands = 'true'
    script.src = `${mediaPipePath()}hands.js`
    script.async = true
    script.onload = () => (window.Hands ? resolve(window.Hands) : fail())
    script.onerror = fail
    if (!existing) document.head.appendChild(script)
  }).catch((error) => {
    handsLibraryPromise = null
    throw error
  })

  return handsLibraryPromise
}

async function verifyLocalAssets() {
  const checks = await Promise.all(REQUIRED_MP_ASSETS.map(async (file) => {
    let response
    try {
      response = await fetch(`${mediaPipePath()}${file}`, { method: 'HEAD', cache: 'no-store' })
    } catch {
      throw new Error(`Cannot reach local MediaPipe asset “${file}”. Check that /public/mediapipe/ is being served.`)
    }
    if (!response.ok) {
      throw new Error(`Missing MediaPipe asset “${file}” (HTTP ${response.status}). Restore the complete public/mediapipe asset folder.`)
    }
    return file
  }))
  return checks.length
}

const ANGLE_THRESHOLD_DEGREES = 145
const MIN_CLEAR_ANGLE_MARGIN_DEGREES = 10

/** Legacy geometric rules for the five illustrative whole-hand poses (kept for tests). */
export function classifyHandPose(landmarks) {
  if (!isValidHandLandmarks(landmarks)) return null
  const fingerAngles = [
    jointAngleDegrees(landmarks[5], landmarks[6], landmarks[8]),
    jointAngleDegrees(landmarks[9], landmarks[10], landmarks[12]),
    jointAngleDegrees(landmarks[13], landmarks[14], landmarks[16]),
    jointAngleDegrees(landmarks[17], landmarks[18], landmarks[20]),
  ]
  const thumbAngle = jointAngleDegrees(landmarks[2], landmarks[3], landmarks[4])
  const features = [...fingerAngles, thumbAngle]
  if (features.some((angle) => !Number.isFinite(angle))) return null
  const fingers = fingerAngles.map((angle) => angle > ANGLE_THRESHOLD_DEGREES)
  const thumb = thumbAngle > ANGLE_THRESHOLD_DEGREES
  const [index, middle, ring, pinky] = fingers

  let id = null
  if (fingers.every(Boolean)) id = 'hello'
  else if (index && middle && !ring && !pinky) id = 'peace'
  else if (index && !middle && !ring && !pinky) id = 'point'
  else if (!fingers.some(Boolean) && thumb) id = 'yes'
  else if (!fingers.some(Boolean) && !thumb) id = 'fist'
  if (!id) return null

  const expected = id === 'hello'
    ? [true, true, true, true, null]
    : id === 'peace'
      ? [true, true, false, false, null]
      : id === 'point'
        ? [true, false, false, false, null]
        : id === 'yes'
          ? [false, false, false, false, true]
          : [false, false, false, false, false]

  const angleMargins = expected
    .map((isExtended, index) => isExtended === null
      ? null
      : Math.abs(features[index] - ANGLE_THRESHOLD_DEGREES))
    .filter((margin) => margin !== null)
  const matchQuality = Math.min(...angleMargins) >= MIN_CLEAR_ANGLE_MARGIN_DEGREES
    ? 'clear'
    : 'low'

  return {
    gesture: GESTURES.find((gesture) => gesture.id === id),
    phrase: GESTURE_TEXT[id],
    matchQuality,
  }
}

/** Build the display payload for a fingerspelling prediction, or null. */
export function classifyAslLetter(landmarks, model) {
  if (!model) return null
  const prediction = predictAslLetters(landmarks, model)
  if (!prediction?.top) return null
  const [best, second] = prediction.ranked
  const margin = best.confidence - (second?.confidence ?? 0)
  const clear = best.confidence >= LETTER_MIN_CONFIDENCE && margin >= LETTER_MIN_MARGIN
  return {
    letter: best.letter,
    confidence: best.confidence,
    margin,
    clear,
    alternatives: prediction.ranked.slice(0, 4).map((item) => ({ letter: item.letter, confidence: item.confidence })),
    info: ASL_ALPHABET_BY_LETTER[best.letter] || null,
  }
}

/** Build a candidate object for a whole-hand sign. */
function signCandidate(sign, quality, letterOverlap = false) {
  return {
    kind: 'sign',
    id: `sign:${sign.id}`,
    confidence: null,
    sign,
    phrase: sign.word,
    quality,
    letterOverlap,
  }
}

function clearCanvas(canvas) {
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  const rect = canvas.getBoundingClientRect()
  if (ctx && rect.width && rect.height) ctx.clearRect(0, 0, rect.width, rect.height)
}

function drawLandmarks(canvas, video, landmarks, mirrored) {
  if (!canvas || !video || !landmarks?.length) return
  const rect = canvas.getBoundingClientRect()
  if (!rect.width || !rect.height) return
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const width = Math.round(rect.width * dpr)
  const height = Math.round(rect.height * dpr)
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width
    canvas.height = height
  }
  const ctx = canvas.getContext('2d')
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, rect.width, rect.height)

  const videoWidth = video.videoWidth || rect.width
  const videoHeight = video.videoHeight || rect.height
  const scale = Math.max(rect.width / videoWidth, rect.height / videoHeight)
  const offsetX = (videoWidth * scale - rect.width) / 2
  const offsetY = (videoHeight * scale - rect.height) / 2
  const xy = (point) => {
    const x = point.x * videoWidth * scale - offsetX
    return [mirrored ? rect.width - x : x, point.y * videoHeight * scale - offsetY]
  }

  ctx.lineWidth = 2.4
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = 'rgba(162, 169, 255, .92)'
  ctx.shadowColor = 'rgba(105, 123, 255, .42)'
  ctx.shadowBlur = 9
  EDGES.forEach(([from, to]) => {
    const [x1, y1] = xy(landmarks[from])
    const [x2, y2] = xy(landmarks[to])
    ctx.beginPath()
    ctx.moveTo(x1, y1)
    ctx.lineTo(x2, y2)
    ctx.stroke()
  })
  ctx.shadowBlur = 10
  landmarks.forEach((point, index) => {
    const [x, y] = xy(point)
    ctx.beginPath()
    ctx.arc(x, y, TIP_IDS.has(index) ? 4.8 : 3.3, 0, Math.PI * 2)
    ctx.fillStyle = TIP_IDS.has(index) ? '#d5d2ff' : '#76d8ff'
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,.88)'
    ctx.lineWidth = 1
    ctx.stroke()
  })
}

/**
 * Runs MediaPipe Hands locally, paints landmarks, and classifies the current
 * hand shape. `mode` selects the vocabulary:
 *   'letters'   → trained ASL fingerspelling model (A–Z)
 *   'signs'     → whole-hand phrase signs (hello / yes / peace / point / fist …)
 *   'sentences' → continuous decoding: non-letter signs + letters, with pauses
 *                 reported through `onBreak` to segment words and sentences.
 */
export default function useHandTracking({
  videoRef, canvasRef, stream, enabled, mirror,
  mode = 'letters', onRecognized, onBreak,
}) {
  const [detection, setDetection] = useState(null)
  const [fps, setFps] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [modelStatus, setModelStatus] = useState('idle')
  const enabledRef = useRef(enabled)
  const mirrorRef = useRef(mirror)
  const modeRef = useRef(mode)
  const onRecognizedRef = useRef(onRecognized)
  const onBreakRef = useRef(onBreak)
  const modelRef = useRef(null)

  useEffect(() => { enabledRef.current = enabled }, [enabled])
  useEffect(() => { mirrorRef.current = mirror }, [mirror])
  useEffect(() => { modeRef.current = mode }, [mode])
  useEffect(() => { onRecognizedRef.current = onRecognized }, [onRecognized])
  useEffect(() => { onBreakRef.current = onBreak }, [onBreak])

  useEffect(() => {
    let cancelled = false
    setModelStatus('loading')
    loadAslModel()
      .then((model) => {
        if (cancelled) return
        modelRef.current = model
        setModelStatus('ready')
      })
      .catch((modelError) => {
        if (cancelled) return
        modelRef.current = null
        setModelStatus('error')
        setError(modelError.message)
      })
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    if (!stream) {
      setDetection(null)
      setFps(0)
      setLoading(false)
      clearCanvas(canvasRef.current)
      return undefined
    }

    let disposed = false
    let hands = null
    let rafId = 0
    let noResultTimer = 0
    let sending = false
    let pipelineFailed = false
    let firstResultReceived = false
    let lastFrameTime = -1
    let frameCount = 0
    let fpsStart = performance.now()
    let absentSince = 0
    let wordBreakEmitted = false
    let sentenceBreakEmitted = false
    const stabilityGate = new RecognitionStabilityGate()
    const smoother = new OneEuroLandmarkSmoother(LANDMARK_SMOOTHER_CONFIG)
    let lastPublishedDetection = null
    setError(null)
    setDetection(null)
    setFps(0)
    setLoading(true)

    const resetAbsence = () => {
      absentSince = 0
      wordBreakEmitted = false
      sentenceBreakEmitted = false
    }
    const noteAbsence = (now) => {
      if (modeRef.current !== 'sentences') return
      if (!absentSince) {
        absentSince = now
        wordBreakEmitted = false
        sentenceBreakEmitted = false
        return
      }
      const absentMs = now - absentSince
      if (!wordBreakEmitted && absentMs >= SEGMENTATION.wordPauseMs) {
        wordBreakEmitted = true
        onBreakRef.current?.({ kind: 'word', at: now })
      }
      if (!sentenceBreakEmitted && absentMs >= SEGMENTATION.sentencePauseMs) {
        sentenceBreakEmitted = true
        onBreakRef.current?.({ kind: 'sentence', at: now })
      }
    }

    const publishDetection = (status, fields = {}) => {
      const next = { status, ...fields }
      const same = lastPublishedDetection?.status === next.status &&
        lastPublishedDetection?.handPresent === next.handPresent &&
        lastPublishedDetection?.candidate?.id === next.candidate?.id &&
        Math.round((lastPublishedDetection?.candidate?.confidence || 0) * 20) === Math.round((next.candidate?.confidence || 0) * 20)
      if (same) return
      lastPublishedDetection = next
      setDetection(next)
    }

    const publishCandidate = (status, handPresent, candidate) => {
      publishDetection(status, { handPresent, mode: modeRef.current, candidate })
    }

    const handleLetter = (filteredLandmarks, now) => {
      const letterMatch = classifyAslLetter(filteredLandmarks, modelRef.current)
      if (!letterMatch || !letterMatch.clear) {
        const gateState = stabilityGate.lowConfidence()
        publishCandidate(gateState.status, true, letterMatch ? {
          kind: 'letter',
          id: `letter:${letterMatch.letter}`,
          letter: letterMatch.letter,
          confidence: letterMatch.confidence,
          alternatives: letterMatch.alternatives,
          info: letterMatch.info,
          quality: 'low',
        } : null)
        return
      }
      const candidate = {
        kind: 'letter',
        id: `letter:${letterMatch.letter}`,
        letter: letterMatch.letter,
        confidence: letterMatch.confidence,
        alternatives: letterMatch.alternatives,
        info: letterMatch.info,
        quality: 'clear',
      }
      const gateState = stabilityGate.observe(candidate.id, now)
      if (gateState.accepted) onRecognizedRef.current?.(candidate)
      publishCandidate(gateState.status, true, candidate)
    }

    const handleSign = (filteredLandmarks, now, { excludeLetterOverlap }) => {
      const match = classifyWordSign(filteredLandmarks, { excludeLetterOverlap })
      if (!match) return false
      const candidate = signCandidate(match.sign, match.quality, match.sign.letterOverlap)
      if (match.quality === 'low') {
        const gateState = stabilityGate.lowConfidence()
        publishCandidate(gateState.status, true, candidate)
        return true
      }
      const gateState = stabilityGate.observe(candidate.id, now)
      if (gateState.accepted) onRecognizedRef.current?.(candidate)
      publishCandidate(gateState.status, true, candidate)
      return true
    }

    const handleResults = (results) => {
      if (disposed) return
      if (!firstResultReceived) {
        firstResultReceived = true
        window.clearTimeout(noResultTimer)
        setLoading(false)
        setError(null)
      }

      const now = performance.now()
      const video = videoRef.current
      const landmarks = results.multiHandLandmarks?.[0]
      if (landmarks && isValidHandLandmarks(landmarks)) {
        resetAbsence()
        const filteredLandmarks = smoother.filter(landmarks, now)
        if (!filteredLandmarks) {
          const gateState = stabilityGate.lowConfidence()
          publishCandidate(gateState.status, true, null)
        } else {
          drawLandmarks(canvasRef.current, video, filteredLandmarks, mirrorRef.current)
          const currentMode = modeRef.current
          if (currentMode === 'signs') {
            if (!handleSign(filteredLandmarks, now, { excludeLetterOverlap: false })) {
              const gateState = stabilityGate.unknownPose()
              publishCandidate(gateState.status, true, null)
            }
          } else if (currentMode === 'sentences') {
            // Prefer whole-hand signs that cannot be mistaken for a letter.
            if (!handleSign(filteredLandmarks, now, { excludeLetterOverlap: true })) {
              handleLetter(filteredLandmarks, now)
            }
          } else {
            handleLetter(filteredLandmarks, now)
          }
        }
      } else if (landmarks) {
        smoother.reset()
        const gateState = stabilityGate.lowConfidence()
        publishCandidate(gateState.status, true, null)
      } else {
        clearCanvas(canvasRef.current)
        noteAbsence(now)
        const gateState = stabilityGate.missingHand()
        if (gateState.status === 'looking') publishCandidate('looking', false, null)
        if (stabilityGate.absentFrames > RECOGNITION_STABILITY_CONFIG.toleratedMissingFrames) smoother.reset()
      }

      frameCount += 1
      if (now - fpsStart >= 1000) {
        setFps(Math.round((frameCount * 1000) / (now - fpsStart)))
        frameCount = 0
        fpsStart = now
      }
    }

    const failPipeline = (cause) => {
      if (disposed || pipelineFailed) return
      pipelineFailed = true
      window.clearTimeout(noResultTimer)
      setLoading(false)
      const detail = cause?.message ? ` Details: ${cause.message}` : ''
      setError(`MediaPipe could not process the camera frame. Check the local WASM, graph, and model assets, then restart the camera.${detail}`)
    }

    const loop = async () => {
      if (disposed) return
      if (!enabledRef.current) {
        stabilityGate.pause()
        smoother.reset()
        resetAbsence()
      }
      const video = videoRef.current
      if (
        enabledRef.current && !pipelineFailed && hands && video && video.readyState >= 2 &&
        video.videoWidth > 0 && video.videoHeight > 0 && !sending && video.currentTime !== lastFrameTime
      ) {
        sending = true
        lastFrameTime = video.currentTime
        try {
          await hands.send({ image: video })
        } catch (sendError) {
          failPipeline(sendError)
        } finally {
          sending = false
        }
      }
      if (!disposed) rafId = requestAnimationFrame(loop)
    }

    const initialize = async () => {
      try {
        await verifyLocalAssets()
        const Hands = await loadHandsLibrary()
        if (disposed) return
        hands = new Hands({ locateFile: (file) => `${mediaPipePath()}${file}` })
        hands.setOptions({
          maxNumHands: 1,
          modelComplexity: 0,
          minDetectionConfidence: 0.62,
          minTrackingConfidence: 0.56,
          selfieMode: false,
        })
        hands.onResults(handleResults)
        noResultTimer = window.setTimeout(() => {
          if (firstResultReceived || disposed) return
          const video = videoRef.current
          const state = video
            ? `Video readyState ${video.readyState}, dimensions ${video.videoWidth}×${video.videoHeight}.`
            : 'The video element is unavailable.'
          failPipeline(new Error(`No MediaPipe result arrived within 20 seconds. ${state}`))
        }, 20000)
        rafId = requestAnimationFrame(loop)
      } catch (initError) {
        if (!disposed) {
          setLoading(false)
          setError(initError?.message || 'MediaPipe Hands could not be initialized.')
        }
      }
    }

    initialize()
    return () => {
      disposed = true
      window.clearTimeout(noResultTimer)
      cancelAnimationFrame(rafId)
      clearCanvas(canvasRef.current)
      if (hands) hands.close()
    }
  }, [stream, videoRef, canvasRef])

  useEffect(() => {
    if (!enabled) {
      setFps(0)
      clearCanvas(canvasRef.current)
    }
  }, [enabled, canvasRef])

  return { detection, fps, loading, error, modelStatus }
}
