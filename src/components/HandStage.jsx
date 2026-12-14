import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react'
import HandCanvas from './HandCanvas.jsx'
import './HandStage.css'

const HandScene = lazy(() => import('./three/HandScene.jsx'))

function supportsWebGL() {
  if (typeof document === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    )
  } catch {
    return false
  }
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!mq) return undefined
    const update = () => setReduced(mq.matches)
    update()
    mq.addEventListener?.('change', update)
    return () => mq.removeEventListener?.('change', update)
  }, [])
  return reduced
}

/**
 * Responsive, lazy 3D stage with graceful fallbacks.
 *
 * - 3D is code-split and only mounted once the stage scrolls into view.
 * - Reduced-motion users (and browsers without WebGL) get the light SVG hand.
 * - The canvas is decorative: the readable meaning lives in real DOM text.
 */
export default function HandStage({
  gesture,
  label,
  output,
  interactive = true,
  className = '',
  fallbackNote = 'Motion reduced — showing a static pose.',
  hint = 'Drag to rotate',
  outputLabel = 'Meaning',
}) {
  const reduced = useReducedMotion()
  const [webgl, setWebgl] = useState(false)
  const [inView, setInView] = useState(false)
  const hostRef = useRef(null)

  useEffect(() => {
    setWebgl(supportsWebGL())
  }, [])

  useEffect(() => {
    const node = hostRef.current
    if (!node || typeof IntersectionObserver === 'undefined') {
      setInView(true)
      return undefined
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => setInView(entry.isIntersecting))
      },
      { rootMargin: '160px' }
    )
    io.observe(node)
    return () => io.disconnect()
  }, [])

  const curls = useMemo(() => gesture?.curls, [gesture])
  const use3D = webgl && !reduced

  return (
    <div ref={hostRef} className={`hand-stage ${className}`}>
      <div className="hand-stage__glow" aria-hidden="true" />
      <div className="hand-stage__canvas" aria-hidden="true">
        {use3D ? (
          inView ? (
            <Suspense fallback={<HandCanvas gesture={gesture} size={340} showJoints={false} />}>
              <HandScene targetCurls={curls} interactive={interactive && !reduced} />
            </Suspense>
          ) : (
            <div className="hand-stage__loading" />
          )
        ) : (
          <HandCanvas gesture={gesture} size={340} showJoints={false} animated={false} />
        )}
      </div>

      <div className="hand-stage__ui">
        {label && <span className="hand-stage__pill">{label}</span>}
        <div className="hand-stage__hint">
          <span className="hand-stage__dot" aria-hidden="true" />
          {use3D ? hint : fallbackNote}
        </div>
      </div>

      {output && (
        <div className="hand-stage__output" aria-live="polite">
          <span className="hand-stage__output-label">{outputLabel}</span>
          <strong>{output}</strong>
        </div>
      )}
    </div>
  )
}
