import { useEffect, useRef, useState } from 'react'
import './Waveform.css'

const BARS = 46

/**
 * Live audio visualisation rendered with plain DOM transforms.
 * No audio is captured — it visualises the speech synthesis envelope.
 */
export default function Waveform({ active, progress = 0 }) {
  const [levels, setLevels] = useState(() => new Array(BARS).fill(0.12))
  const raf = useRef(0)

  useEffect(() => {
    if (!active) {
      setLevels(new Array(BARS).fill(0.12))
      return undefined
    }
    let t = 0
    const tick = () => {
      t += 0.12
      const next = new Array(BARS).fill(0).map((_, i) => {
        const base = 0.28 + 0.72 * Math.abs(Math.sin(t + i * 0.42))
        const jitter = Math.random() * 0.3
        return Math.min(1, base * (0.6 + jitter))
      })
      setLevels(next)
      raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf.current)
  }, [active])

  return (
    <div className={`wave ${active ? 'is-active' : ''}`} aria-hidden="true">
      {levels.map((lvl, i) => (
        <span
          key={i}
          className="wave__bar"
          style={{
            transform: `scaleY(${Math.max(0.08, lvl)})`,
            opacity: active ? 0.35 + lvl * 0.65 : 0.4,
            transitionDelay: `${i * 6}ms`,
          }}
        />
      ))}
      {progress > 0 && (
        <span className="wave__progress" style={{ width: `${Math.min(100, progress)}%` }} />
      )}
    </div>
  )
}
