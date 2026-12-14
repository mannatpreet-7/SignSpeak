import { Suspense, lazy, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { experience } from '../three/experienceStore.js'
import './SpatialBackground.css'

const SpatialScene = lazy(() => import('../three/SpatialScene.jsx'))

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
 * One persistent, lazy WebGL atmosphere for the whole app.
 * Decorative only: pointer-events are disabled, and reduced-motion users
 * (or devices without WebGL) keep the CSS-only backdrop.
 */
export default function SpatialBackground() {
  const location = useLocation()
  const reduced = useReducedMotion()
  const [webgl, setWebgl] = useState(false)
  const [hidden, setHidden] = useState(false)

  useEffect(() => {
    setWebgl(supportsWebGL())
  }, [])

  useEffect(() => {
    experience.route = location.pathname
    experience.progress = 0
  }, [location.pathname])

  useEffect(() => {
    if (typeof window === 'undefined') return undefined

    const onPointer = (event) => {
      experience.pointer.x = (event.clientX / window.innerWidth) * 2 - 1
      experience.pointer.y = (event.clientY / window.innerHeight) * 2 - 1
    }
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight
      experience.progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
    }
    const onVisibility = () => {
      experience.hidden = document.hidden
      setHidden(document.hidden)
    }

    window.addEventListener('pointermove', onPointer, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    document.addEventListener('visibilitychange', onVisibility)
    onScroll()

    return () => {
      window.removeEventListener('pointermove', onPointer)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  const enabled = webgl && !reduced

  return (
    <div className="spatial-canvas" aria-hidden="true">
      {enabled && (
        <Suspense fallback={null}>
          <SpatialScene frameloop={hidden ? 'never' : 'always'} />
        </Suspense>
      )}
    </div>
  )
}