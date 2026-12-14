import { useRef } from 'react'

/** Pointer-driven 3D tilt with a cursor spotlight. Skips itself for reduced motion. */
export default function useTilt({ max = 9, scale = 1.015 } = {}) {
  const ref = useRef(null)

  const reset = () => {
    const el = ref.current
    if (!el) return
    el.style.setProperty('--rx', '0deg')
    el.style.setProperty('--ry', '0deg')
    el.style.setProperty('--s', '1')
    el.style.setProperty('--mx', '50%')
    el.style.setProperty('--my', '50%')
  }

  const onPointerMove = (event) => {
    const el = ref.current
    if (!el) return
    if (event.pointerType === 'touch') return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const rect = el.getBoundingClientRect()
    const px = (event.clientX - rect.left) / rect.width
    const py = (event.clientY - rect.top) / rect.height
    el.style.setProperty('--ry', `${(px - 0.5) * max * 2}deg`)
    el.style.setProperty('--rx', `${(0.5 - py) * max * 2}deg`)
    el.style.setProperty('--s', String(scale))
    el.style.setProperty('--mx', `${px * 100}%`)
    el.style.setProperty('--my', `${py * 100}%`)
  }

  return { ref, onPointerMove, onPointerLeave: reset }
}
