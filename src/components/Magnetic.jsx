import { useRef } from 'react'
import './Magnetic.css'

/**
 * Wraps a control so it "leans" toward the cursor when hovered — a small,
 * tactile micro-interaction. Disabled for reduced-motion and coarse pointers.
 */
export default function Magnetic({ children, strength = 0.34, max = 12, className = '' }) {
  const ref = useRef(null)

  const onPointerMove = (event) => {
    const el = ref.current
    if (!el) return
    if (event.pointerType === 'touch') return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const rect = el.getBoundingClientRect()
    const dx = (event.clientX - (rect.left + rect.width / 2)) * strength
    const dy = (event.clientY - (rect.top + rect.height / 2)) * strength
    const cx = Math.max(-max, Math.min(max, dx))
    const cy = Math.max(-max, Math.min(max, dy))
    el.style.transform = `translate3d(${cx}px, ${cy}px, 0)`
  }

  const reset = () => {
    if (ref.current) ref.current.style.transform = ''
  }

  return (
    <span
      ref={ref}
      className={`magnetic ${className}`}
      onPointerMove={onPointerMove}
      onPointerLeave={reset}
    >
      {children}
    </span>
  )
}
