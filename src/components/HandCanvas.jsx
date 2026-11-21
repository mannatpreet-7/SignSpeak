import { useEffect, useRef, useState } from 'react'
import './HandCanvas.css'

/**
 * A parametric, dependency-free SVG hand.
 *
 * Each finger is a 4-joint kinematic chain (MCP → PIP → DIP → TIP) driven by a
 * single "curl" scalar between 0 (extended) and 1 (closed). Curling rotates the
 * joints inwards towards the palm, so every pose in the gesture library can be
 * rendered from plain numbers.
 */

const FINGERS = [
  { key: 'thumb', base: [58, 182], angle: -40, seg: [24, 16, 11], side: 1, width: 9 },
  { key: 'index', base: [76, 131], angle: -7, seg: [26, 17, 11], side: 1, width: 10 },
  { key: 'middle', base: [98, 122], angle: -1, seg: [29, 18, 12], side: 1, width: 10.5 },
  { key: 'ring', base: [118, 126], angle: 6, seg: [26, 17, 11], side: -1, width: 9.5 },
  { key: 'pinky', base: [136, 137], angle: 14, seg: [20, 13, 9], side: -1, width: 8 },
]

const CURL_STEPS = [
  { rot: 80, at: 0 },
  { rot: 80, at: 1 },
  { rot: 46, at: 2 },
]

const rad = (deg) => (deg * Math.PI) / 180

const NEUTRAL_CURLS = { thumb: 0, index: 0, middle: 0, ring: 0, pinky: 0 }

function buildHand(gesture, curls) {
  const splay = gesture?.splay || {}
  const bones = []
  const joints = []
  const landmarks = []

  FINGERS.forEach((finger) => {
    const curl = curls[finger.key] ?? 0
    const baseAngle = finger.angle + (splay[finger.key] || 0)
    const pts = [finger.base.slice()]
    let angle = baseAngle
    let [x, y] = finger.base

    for (let s = 0; s < finger.seg.length; s++) {
      angle += finger.side * curl * CURL_STEPS[s].rot
      const len = finger.seg[s]
      x += Math.sin(rad(angle)) * len
      y -= Math.cos(rad(angle)) * len
      pts.push([x, y])
    }

    bones.push({ key: finger.key, pts, width: finger.width, curl })
    joints.push(...pts.map((p, i) => ({ key: `${finger.key}-${i}`, p, big: i === 0 || i === 3 })))
    pts.forEach((p) => landmarks.push(p))
  })

  const wrist = [100, 206]
  landmarks.unshift(wrist)

  // Palm outline: wrist → thumb side → finger bases → pinky side → wrist
  const palm = [
    wrist,
    [56, 188],
    [64, 158],
    FINGERS[1].base,
    FINGERS[2].base,
    FINGERS[3].base,
    FINGERS[4].base,
    [140, 160],
    [140, 192],
  ]

  return { bones, joints, landmarks, palm, wrist }
}

/** Smoothly interpolates curl values toward the target pose. */
function useAnimatedCurls(target, enabled) {
  const [curls, setCurls] = useState(() => ({ ...target }))
  const current = useRef({ ...target })
  const raf = useRef(0)

  useEffect(() => {
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (!enabled || reduceMotion) {
      current.current = { ...target }
      setCurls({ ...target })
      return undefined
    }
    let last = performance.now()
    const tick = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      const k = 1 - Math.pow(0.001, dt)
      let moved = false
      const next = {}
      Object.keys(target).forEach((key) => {
        const from = current.current[key] ?? target[key]
        const to = target[key]
        const val = from + (to - from) * k
        next[key] = val
        if (Math.abs(to - val) > 0.0015) moved = true
      })
      current.current = next
      setCurls(next)
      raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf.current)
  }, [target, enabled])

  return curls
}

export default function HandCanvas({
  gesture,
  size = 220,
  animated = true,
  showJoints = true,
  className = '',
  style = {},
}) {
  const target = gesture?.curls || NEUTRAL_CURLS
  const poseKey = JSON.stringify(target)

  // Keep a stable object identity per pose so the animation hook does not reset.
  const [pose, setPose] = useState(() => target)
  useEffect(() => {
    setPose(target)
  }, [poseKey]) // eslint-disable-line react-hooks/exhaustive-deps

  const curls = useAnimatedCurls(pose, animated)
  const hand = buildHand(gesture, curls)
  const uid = `hc${Math.abs(hashString(poseKey))}`

  return (
    <div className={`hand ${className}`} style={{ width: size, height: size, ...style }}>
      <svg viewBox="18 44 168 178" width="100%" height="100%" role="img" aria-hidden="true">
        <defs>
          <linearGradient id={`${uid}-palm`} x1="0" y1="0" x2="0.6" y2="1">
            <stop offset="0" stopColor="#4b8bff" stopOpacity="0.34" />
            <stop offset="0.55" stopColor="#22e0ff" stopOpacity="0.16" />
            <stop offset="1" stopColor="#7c5cff" stopOpacity="0.12" />
          </linearGradient>
          <linearGradient id={`${uid}-bone`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#8fd4ff" />
            <stop offset="0.5" stopColor="#4b8bff" />
            <stop offset="1" stopColor="#2d6bff" />
          </linearGradient>
          <filter id={`${uid}-glow`} x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="4.5" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <g filter={`url(#${uid}-glow)`}>
          <polygon
            points={hand.palm.map((p) => p.join(',')).join(' ')}
            fill={`url(#${uid}-palm)`}
            stroke="rgba(125, 200, 255, 0.45)"
            strokeWidth="1.4"
          />

          {hand.bones.map((b) => (
            <polyline
              key={b.key}
              points={b.pts.map((p) => p.join(',')).join(' ')}
              fill="none"
              stroke={`url(#${uid}-bone)`}
              strokeWidth={b.width}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={0.95}
            />
          ))}

          <polyline
            points={[hand.wrist, FINGERS[0].base].map((p) => p.join(',')).join(' ')}
            fill="none"
            stroke={`url(#${uid}-bone)`}
            strokeWidth="9"
            strokeLinecap="round"
            opacity="0.95"
          />

          {showJoints &&
            hand.joints.map((j) => (
              <circle
                key={j.key}
                cx={j.p[0]}
                cy={j.p[1]}
                r={j.big ? 4.6 : 2.9}
                fill="#dff4ff"
                opacity={j.big ? 0.95 : 0.7}
              />
            ))}

          <circle cx={hand.wrist[0]} cy={hand.wrist[1]} r="6.5" fill="#dff4ff" opacity="0.95" />
        </g>
      </svg>
    </div>
  )
}

function hashString(str) {
  let h = 0
  for (let i = 0; i < str.length; i++) {
    h = (Math << 5) - Math + str.charCodeAt(i)
    h |= 0
  }
  return h
}
