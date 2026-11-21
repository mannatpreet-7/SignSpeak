import { useEffect, useRef, useState } from 'react'
import { clearLandmarkCanvas, drawHandSkeleton } from '../utils/landmarkCanvas.js'

const MP_PATH = '/mediapipe/'
const REQUIRED_ASSETS = [
  'hands.binarypb',
  'hands_solution_packed_assets.data',
  'hands_solution_packed_assets_loader.js',
  'hands_solution_wasm_bin.js',
  'hands_solution_wasm_bin.wasm',
  'hands_solution_simd_wasm_bin.js',
  'hands_solution_simd_wasm_bin.wasm',
  'hand_landmark_lite.tflite',
]

let handsLibraryPromise

async function checkLocalAssets() {
  await Promise.all(REQUIRED_ASSETS.map(async (asset) => {
    const response = await fetch(`${MP_PATH}${asset}`, { method: 'HEAD', cache: 'no-store' })
    if (!response.ok) throw new Error(`Local MediaPipe asset missing: ${asset} (HTTP ${response.status}).`)
  }))
}

function loadHandsLibrary() {
  if (window.Hands) return Promise.resolve(window.Hands)
  if (handsLibraryPromise) return handsLibraryPromise
  handsLibraryPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-mediapipe-hands]')
    const script = existing || document.createElement('script')
    const fail = () => {
      script.remove()
      reject(new Error('Could not load the local MediaPipe Hands library from /mediapipe/hands.js.'))
    }
    script.dataset.mediapipeHands = 'true'
    script.src = `${MP_PATH}hands.js`
    script.async = true
    script.onload = () => window.Hands ? resolve(window.Hands) : fail()
    script.onerror = fail
    if (!existing) document.head.appendChild(script)
  }).catch((error) => {
    handsLibraryPromise = null
    throw error
  })
  return handsLibraryPromise
}

function copyLandmarks(points) {
  return points.slice(0, 21).map(({ x, y, z = 0 }) => ({
    x: Number(x),
    y: Number(y),
    z: Number(z),
  }))
}

/**
 * Isolated one-hand landmark stream for the Dynamic Gesture Studio only.
 * This owns its own MediaPipe Hands instance and never calls the static classifier.
 */
export default function useDynamicLandmarks({ videoRef, canvasRef, stream, enabled, onLandmarks }) {
  const [loading, setLoading] = useState(false)
  const [handDetected, setHandDetected] = useState(false)
  const [error, setError] = useState(null)
  const [fps, setFps] = useState(0)
  const enabledRef = useRef(enabled)
  const onLandmarksRef = useRef(onLandmarks)
  const mirrorRef = useRef(true)

  useEffect(() => { enabledRef.current = enabled }, [enabled])
  useEffect(() => { onLandmarksRef.current = onLandmarks }, [onLandmarks])

  useEffect(() => {
    if (!stream) {
      setLoading(false)
      setHandDetected(false)
      setFps(0)
      setError(null)
      clearLandmarkCanvas(canvasRef.current)
      return undefined
    }

    let disposed = false
    let hands = null
    let frameRequest = 0
    let sending = false
    let pipelineFailed = false
    let lastVideoTime = -1
    let frameCount = 0
    let fpsStartedAt = performance.now()
    let hadHand = false
    setError(null)
    setLoading(true)
    setHandDetected(false)
    setFps(0)

    const handleResults = (results) => {
      if (disposed) return
      const detected = results.multiHandLandmarks?.[0]
      if (detected?.length >= 21) {
        const landmarks = copyLandmarks(detected)
        drawHandSkeleton(canvasRef.current, landmarks, { mirrored: mirrorRef.current })
        if (!hadHand) setHandDetected(true)
        hadHand = true
        onLandmarksRef.current?.(landmarks, performance.now())
      } else {
        clearLandmarkCanvas(canvasRef.current)
        if (hadHand) setHandDetected(false)
        hadHand = false
      }

      frameCount += 1
      const now = performance.now()
      if (now - fpsStartedAt >= 1000) {
        setFps(Math.round(frameCount * 1000 / (now - fpsStartedAt)))
        frameCount = 0
        fpsStartedAt = now
      }
    }

    const fail = (cause) => {
      if (disposed || pipelineFailed) return
      pipelineFailed = true
      setLoading(false)
      setError(cause?.message || 'The local hand tracker could not start.')
    }

    const loop = async () => {
      if (disposed) return
      const video = videoRef.current
      if (
        enabledRef.current && !pipelineFailed && hands && video && video.readyState >= 2 &&
        video.videoWidth > 0 && video.videoHeight > 0 &&
        !sending && video.currentTime !== lastVideoTime
      ) {
        sending = true
        lastVideoTime = video.currentTime
        try {
          await hands.send({ image: video })
        } catch (sendError) {
          fail(sendError)
        } finally {
          sending = false
        }
      }
      if (!disposed) frameRequest = requestAnimationFrame(loop)
    }

    const initialize = async () => {
      try {
        await checkLocalAssets()
        const Hands = await loadHandsLibrary()
        if (disposed) return
        hands = new Hands({ locateFile: (file) => `${MP_PATH}${file}` })
        hands.setOptions({
          maxNumHands: 1,
          modelComplexity: 0,
          minDetectionConfidence: 0.62,
          minTrackingConfidence: 0.56,
          selfieMode: false,
        })
        hands.onResults(handleResults)
        setLoading(false)
        frameRequest = requestAnimationFrame(loop)
      } catch (initError) {
        fail(initError)
      }
    }

    initialize()
    return () => {
      disposed = true
      cancelAnimationFrame(frameRequest)
      clearLandmarkCanvas(canvasRef.current)
      if (hands) hands.close()
    }
  }, [stream, videoRef, canvasRef])

  return { loading, handDetected, error, fps }
}
