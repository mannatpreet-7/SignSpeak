import { useCallback, useEffect, useRef, useState } from 'react'

/** Browser-local webcam lifecycle. The camera stream is never sent to a SignSpeak server. */
export default function useMediaStream() {
  const streamRef = useRef(null)
  const requestIdRef = useRef(0)
  const pendingStartRef = useRef(null)
  const [stream, setStream] = useState(null)
  const [error, setError] = useState(null)
  const [active, setActive] = useState(false)
  const [devices, setDevices] = useState([])

  const stop = useCallback(() => {
    // Invalidate a still-pending permission request; its eventual stream is stopped on arrival.
    requestIdRef.current += 1
    pendingStartRef.current = null
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
    setStream(null)
    setActive(false)
  }, [])

  const start = useCallback((deviceId) => {
    if (!navigator.mediaDevices?.getUserMedia) {
      const message = 'Camera access is unavailable here. Open SignSpeak in a modern browser over HTTPS (or localhost) and allow camera permissions.'
      setError(message)
      return Promise.resolve(null)
    }
    if (streamRef.current) return Promise.resolve(streamRef.current)
    if (pendingStartRef.current) return pendingStartRef.current

    const policy = document.permissionsPolicy || document.featurePolicy
    if (policy?.allowsFeature && !policy.allowsFeature('camera')) {
      setError('This embedded preview blocks camera access. To use gesture recognition, run SignSpeak on localhost or open it from a top-level HTTPS site that allows camera access.')
      return Promise.resolve(null)
    }

    setError(null)
    const requestId = ++requestIdRef.current
    const constraints = {
      video: deviceId
        ? { deviceId: { exact: deviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }
        : { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false,
    }

    const pending = Promise.resolve()
      .then(() => requestId === requestIdRef.current ? navigator.mediaDevices.getUserMedia(constraints) : null)
      .then((media) => {
        if (!media) return null
        if (requestId !== requestIdRef.current) {
          media.getTracks().forEach((track) => track.stop())
          return null
        }
        streamRef.current = media
        setStream(media)
        setActive(true)
        return media
      })
      .catch((err) => {
        if (requestId !== requestIdRef.current) return null
        const message =
          err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError'
            ? (typeof window !== 'undefined' && window.self !== window.top
              ? 'The embedded preview was not granted camera access. Run SignSpeak on localhost or open it from a top-level HTTPS site to use the webcam.'
              : 'Camera permission was denied. Allow camera access for this site in your browser settings, then try again.')
            : err?.name === 'NotFoundError'
              ? 'No camera was found. Connect a webcam and try again.'
              : err?.name === 'NotReadableError'
                ? 'Your camera is already in use by another app. Close that app and try again.'
                : err?.name === 'OverconstrainedError'
                  ? 'The selected camera does not support the requested video settings.'
                  : err?.name === 'SecurityError'
                    ? 'Camera access requires a secure HTTPS connection or localhost.'
                    : err?.message || 'Unable to start the camera. Check your camera connection and browser permissions.'
        setError(message)
        setActive(false)
        return null
      })
      .finally(() => {
        if (requestId === requestIdRef.current) pendingStartRef.current = null
      })

    pendingStartRef.current = pending
    return pending
  }, [])

  const refreshDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return
    try {
      const all = await navigator.mediaDevices.enumerateDevices()
      setDevices(all.filter((device) => device.kind === 'videoinput'))
    } catch {
      /* Device labels may remain unavailable until the user grants permission. */
    }
  }, [])

  useEffect(() => {
    refreshDevices()
    return stop
  }, [refreshDevices, stop])

  return { stream, active, error, start, stop, devices, refreshDevices }
}
