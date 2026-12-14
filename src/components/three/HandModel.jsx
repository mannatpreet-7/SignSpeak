import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

/**
 * A procedural 3D hand.
 *
 * Every finger is a kinematic chain of three rounded phalanxes. One scalar per
 * finger (0 = extended → 1 = curled) drives each joint, so any pose in the
 * gesture library is expressible with plain numbers. Targets are interpolated
 * every frame, which animates transitions between poses instead of snapping.
 *
 * Small blue dots float just in front of each joint — a nod to MediaPipe's
 * 21-landmark model, kept decorative and subtle.
 */

const MCP = 1.4
const PIP = 1.5
const DIP = 0.98

const FINGERS = [
  {
    key: 'index',
    base: [-0.44, 0.5, 0.05],
    rot: [0, 0, 0.1],
    lens: [0.6, 0.4, 0.28],
    radii: [0.121, 0.104, 0.09],
    relax: 0.12,
    curl: [MCP, PIP, DIP],
  },
  {
    key: 'middle',
    base: [-0.145, 0.53, 0.04],
    rot: [0, 0, 0.01],
    lens: [0.66, 0.44, 0.3],
    radii: [0.127, 0.11, 0.095],
    relax: 0.09,
    curl: [MCP, PIP, DIP],
  },
  {
    key: 'ring',
    base: [0.155, 0.5, 0.04],
    rot: [0, 0, -0.1],
    lens: [0.6, 0.4, 0.28],
    radii: [0.119, 0.103, 0.089],
    relax: 0.12,
    curl: [MCP, PIP, DIP],
  },
  {
    key: 'pinky',
    base: [0.44, 0.43, 0.03],
    rot: [0, 0, -0.24],
    lens: [0.48, 0.33, 0.24],
    radii: [0.106, 0.09, 0.078],
    relax: 0.17,
    curl: [MCP, PIP, DIP],
  },
  {
    key: 'thumb',
    base: [-0.66, -0.2, 0.2],
    rot: [0, -0.55, 1.18],
    lens: [0.5, 0.38, 0.28],
    radii: [0.135, 0.114, 0.098],
    curl: [0.55, 0.95, 0.75],
  },
]

const NEUTRAL = { thumb: 0.05, index: 0.04, middle: 0.04, ring: 0.05, pinky: 0.06 }

function usePalmGeometry() {
  return useMemo(() => {
    // A palm that is wider at the knuckles and narrows toward the wrist.
    const pts = [
      new THREE.Vector2(-0.8, 0.6),
      new THREE.Vector2(0.84, 0.6),
      new THREE.Vector2(0.62, -0.52),
      new THREE.Vector2(-0.52, -0.66),
    ]
    const r = 0.24
    const shape = new THREE.Shape()
    for (let i = 0; i < pts.length; i++) {
      const p1 = pts[i]
      const p0 = pts[(i - 1 + pts.length) % pts.length]
      const p2 = pts[(i + 1) % pts.length]
      const v1 = new THREE.Vector2().subVectors(p0, p1).normalize()
      const v2 = new THREE.Vector2().subVectors(p2, p1).normalize()
      const a = p1.clone().addScaledVector(v1, r)
      const b = p1.clone().addScaledVector(v2, r)
      if (i === 0) shape.moveTo(a.x, a.y)
      else shape.lineTo(a.x, a.y)
      shape.quadraticCurveTo(p1.x, p1.y, b.x, b.y)
    }
    shape.closePath()
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.42,
      bevelEnabled: true,
      bevelThickness: 0.11,
      bevelSize: 0.11,
      bevelSegments: 6,
      curveSegments: 12,
    })
    geo.center()
    return geo
  }, [])
}

function Finger({ spec, registerSeg, registerPulse, handMat, markMat, dotGeo }) {
  const caps = useMemo(
    () => spec.lens.map((len, i) => new THREE.CapsuleGeometry(spec.radii[i], len, 6, 16)),
    [spec]
  )
  const fillers = useMemo(
    () => spec.radii.map((r) => new THREE.SphereGeometry(r * 1.02, 18, 14)),
    [spec]
  )

  return (
    <group position={spec.base} rotation={spec.rot}>
      <group ref={(el) => registerSeg(spec.key, 0, el)}>
        <mesh geometry={caps[0]} material={handMat} position={[0, spec.lens[0] / 2, 0]} />
        <mesh geometry={fillers[0]} material={handMat} />
        <mesh geometry={dotGeo} material={markMat} position={[0, 0, 0.14]} ref={registerPulse} />
        <group position={[0, spec.lens[0], 0]} ref={(el) => registerSeg(spec.key, 1, el)}>
          <mesh geometry={caps[1]} material={handMat} position={[0, spec.lens[1] / 2, 0]} />
          <mesh geometry={fillers[1]} material={handMat} />
          <mesh geometry={dotGeo} material={markMat} position={[0, 0, 0.13]} ref={registerPulse} />
          <group position={[0, spec.lens[1], 0]} ref={(el) => registerSeg(spec.key, 2, el)}>
            <mesh geometry={caps[2]} material={handMat} position={[0, spec.lens[2] / 2, 0]} />
            <mesh geometry={fillers[2]} material={handMat} />
            <mesh geometry={dotGeo} material={markMat} position={[0, 0, 0.11]} ref={registerPulse} />
            <mesh
              geometry={dotGeo}
              material={markMat}
              position={[0, spec.lens[2], 0.08]}
              ref={registerPulse}
            />
          </group>
        </group>
      </group>
    </group>
  )
}

export default function HandModel({ curls = NEUTRAL }) {
  const palmGeo = usePalmGeometry()
  const wristGeo = useMemo(() => new THREE.CapsuleGeometry(0.3, 0.4, 8, 20), [])
  const dotGeo = useMemo(() => new THREE.SphereGeometry(0.045, 12, 10), [])

  const handMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#f1ebff',
        roughness: 0.44,
        metalness: 0.03,
        clearcoat: 0.65,
        clearcoatRoughness: 0.32,
        sheen: 0.7,
        sheenColor: new THREE.Color('#b7a6ff'),
        emissive: new THREE.Color('#2f4dff'),
        emissiveIntensity: 0.03,
      }),
    []
  )
  const markMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#2f4dff',
        toneMapped: false,
        transparent: true,
        opacity: 0.85,
      }),
    []
  )

  const segRefs = useRef({})
  const pulseRefs = useRef(new Set())
  const current = useRef({ ...NEUTRAL })

  const registerSeg = (key, index, el) => {
    if (!el) return
    if (!segRefs.current[key]) segRefs.current[key] = []
    segRefs.current[key][index] = el
  }
  const registerPulse = (el) => {
    if (!el) return
    if (el.userData.phase === undefined) el.userData.phase = Math.random() * Math.PI * 2
    pulseRefs.current.add(el)
  }

  useEffect(() => () => pulseRefs.current.clear(), [])

  useFrame((_, dt) => {
    const k = 1 - Math.pow(0.0016, Math.min(dt, 0.05))
    const next = {}
    FINGERS.forEach((f) => {
      const to = curls[f.key] ?? 0
      const from = current.current[f.key] ?? to
      next[f.key] = from + (to - from) * k
    })
    current.current = next

    FINGERS.forEach((f) => {
      const c = next[f.key]
      const groups = segRefs.current[f.key] || []
      groups.forEach((g, i) => {
        if (g) g.rotation.x = (i === 0 ? f.relax || 0 : 0) + c * f.curl[i]
      })
    })

    const t = performance.now() * 0.001
    pulseRefs.current.forEach((el) => {
      const s = 1 + Math.sin(t * 2 + el.userData.phase) * 0.18
      el.scale.setScalar(s)
    })
  })

  return (
    <group position={[0, -0.5, 0]}>
      <mesh geometry={palmGeo} material={handMat} position={[0, 0.02, 0]} />
      <mesh geometry={wristGeo} material={handMat} position={[0, -0.82, 0]} />

      {FINGERS.map((spec) => (
        <Finger
          key={spec.key}
          spec={spec}
          handMat={handMat}
          markMat={markMat}
          dotGeo={dotGeo}
          registerSeg={registerSeg}
          registerPulse={registerPulse}
        />
      ))}
    </group>
  )
}