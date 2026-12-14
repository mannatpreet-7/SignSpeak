import { useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { experience, paletteFor, ROUTE_CAMERA } from './experienceStore.js'

/* ------------------------------------------------------------------ */
/* Shared, mutable palette (lerps between route accents)               */
/* ------------------------------------------------------------------ */
const palette = {
  a: new THREE.Color('#6f8cff'),
  b: new THREE.Color('#cbbdff'),
}
const tmpA = new THREE.Color()
const tmpB = new THREE.Color()

function makeSprite() {
  if (typeof document === 'undefined') return null
  const size = 64
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.4, 'rgba(200,190,255,0.65)')
  g.addColorStop(1, 'rgba(120,110,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(canvas)
  tex.needsUpdate = true
  return tex
}

/* ------------------------------------------------------------------ */
/* Camera rig — scroll drives depth, pointer adds drift                */
/* ------------------------------------------------------------------ */
function CameraRig() {
  const { camera } = useThree()
  const current = useRef({ x: 0, y: 0, z: 9 })

  useFrame((state, dt) => {
    const route = ROUTE_CAMERA[experience.route] || ROUTE_CAMERA.default
    const p = experience.pointer
    const prog = experience.progress
    const tx = p.x * 0.55 + route.x
    const ty = -p.y * 0.35 + route.y - prog * 0.7
    const tz = 9 + route.z - prog * 1.6
    const k = Math.min(1, dt * 2.2)
    current.current.x += (tx - current.current.x) * k
    current.current.y += (ty - current.current.y) * k
    current.current.z += (tz - current.current.z) * k
    camera.position.set(current.current.x, current.current.y, current.current.z)
    camera.lookAt(0, -prog * 0.5, -1.5)
  })
  return null
}

/* ------------------------------------------------------------------ */
/* Receding grid floor                                                */
/* ------------------------------------------------------------------ */
function GridFloor() {
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uA: { value: new THREE.Color('#6f8cff') },
      uB: { value: new THREE.Color('#cbbdff') },
    }),
    []
  )

  useFrame((state) => {
    uniforms.uTime.value = state.clock.elapsedTime
    uniforms.uA.value.copy(palette.a)
    uniforms.uB.value.copy(palette.b)
  })

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.7, -4]}>
      <planeGeometry args={[60, 60]} />
      <shaderMaterial
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        vertexShader={`
          varying vec2 vUv;
          void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }
        `}
        fragmentShader={`
          precision highp float;
          varying vec2 vUv;
          uniform float uTime;
          uniform vec3 uA;
          uniform vec3 uB;
          float gridLine(vec2 uv, float scale){
            vec2 g = fract(uv * scale - 0.5);
            vec2 d = abs(g - 0.5);
            return 1.0 - smoothstep(0.0, 0.018, min(d.x, d.y));
          }
          void main(){
            vec2 uv = vUv;
            uv.y += uTime * 0.018;
            float g = gridLine(uv, 34.0);
            float depth = smoothstep(0.02, 0.32, vUv.y) * (1.0 - smoothstep(0.6, 0.98, vUv.y));
            float r = length(vUv - 0.5);
            float edge = 1.0 - smoothstep(0.22, 0.5, r);
            vec3 col = mix(uA, uB, vUv.y);
            gl_FragColor = vec4(col, g * depth * edge * 0.34);
          }
        `}
      />
    </mesh>
  )
}

/* ------------------------------------------------------------------ */
/* Drifting dust                                                      */
/* ------------------------------------------------------------------ */
function Dust({ count = 240, sprite }) {
  const ref = useRef()
  const geo = useMemo(() => {
    const positions = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 20
      positions[i * 3 + 1] = (Math.random() - 0.5) * 12
      positions[i * 3 + 2] = -2 - Math.random() * 13
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    return g
  }, [count])

  useFrame((state) => {
    if (!ref.current) return
    const t = state.clock.elapsedTime
    ref.current.rotation.y = t * 0.008
    ref.current.position.y = Math.sin(t * 0.12) * 0.4
    const mat = ref.current.material
    if (mat) mat.color.copy(palette.a)
  })

  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial
        size={0.06}
        map={sprite || undefined}
        transparent
        opacity={0.5}
        depthWrite={false}
        sizeAttenuation
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </points>
  )
}

/* ------------------------------------------------------------------ */
/* Volumetric orbs (fresnel shells)                                   */
/* ------------------------------------------------------------------ */
function Orb({ position, radius, tint, drift = 1 }) {
  const ref = useRef()
  const mat = useRef()
  const base = useMemo(() => new THREE.Color(tint), [tint])
  const uniforms = useMemo(() => ({ uColor: { value: base.clone() } }), [base])

  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (ref.current) {
      ref.current.position.x = position[0] + Math.sin(t * 0.12 * drift) * 0.7
      ref.current.position.y = position[1] + Math.cos(t * 0.1 * drift) * 0.5
      ref.current.rotation.y = t * 0.05
    }
    if (mat.current) {
      mat.current.uniforms.uColor.value.copy(base).lerp(palette.a, 0.25)
    }
  })

  return (
    <mesh ref={ref} position={position}>
      <icosahedronGeometry args={[radius, 5]} />
      <shaderMaterial
        ref={mat}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        uniforms={uniforms}
        vertexShader={`
          varying vec3 vNormal;
          varying vec3 vView;
          void main(){
            vNormal = normalize(normalMatrix * normal);
            vec4 mv = modelViewMatrix * vec4(position,1.0);
            vView = normalize(-mv.xyz);
            gl_Position = projectionMatrix * mv;
          }
        `}
        fragmentShader={`
          precision highp float;
          uniform vec3 uColor;
          varying vec3 vNormal;
          varying vec3 vView;
          void main(){
            float f = pow(1.0 - max(dot(vNormal, vView), 0.0), 2.6);
            gl_FragColor = vec4(uColor, f * 0.2);
          }
        `}
      />
    </mesh>
  )
}

/* ------------------------------------------------------------------ */
/* MediaPipe-style landmark constellation — the site's signature      */
/* ------------------------------------------------------------------ */
const HAND_POINTS = [
  [0.0, 0.0, 0.0],
  [-0.32, 0.28, 0.06], [-0.52, 0.5, 0.12], [-0.66, 0.68, 0.18], [-0.78, 0.82, 0.22],
  [-0.28, 0.72, 0.02], [-0.34, 1.02, 0.03], [-0.38, 1.24, 0.04], [-0.42, 1.42, 0.05],
  [-0.08, 0.78, 0.0], [-0.08, 1.12, 0.0], [-0.08, 1.38, 0.0], [-0.08, 1.58, 0.0],
  [0.12, 0.74, -0.01], [0.16, 1.04, -0.01], [0.19, 1.28, -0.01], [0.21, 1.46, -0.01],
  [0.32, 0.66, -0.02], [0.38, 0.9, -0.02], [0.42, 1.08, -0.02], [0.45, 1.22, -0.02],
]
const HAND_BONES = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
]

function LandmarkHand({ sprite, mobile }) {
  const group = useRef()
  const pointsMat = useRef()
  const lineMat = useRef()

  const { pointGeo, lineGeo } = useMemo(() => {
    const p = new THREE.BufferGeometry()
    p.setAttribute('position', new THREE.Float32BufferAttribute(HAND_POINTS.flat(), 3))
    const segments = []
    HAND_BONES.forEach(([a, b]) => segments.push(...HAND_POINTS[a], ...HAND_POINTS[b]))
    const l = new THREE.BufferGeometry()
    l.setAttribute('position', new THREE.Float32BufferAttribute(segments, 3))
    return { pointGeo: p, lineGeo: l }
  }, [])

  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (group.current) {
      group.current.rotation.y = 0.5 + Math.sin(t * 0.22) * 0.28 + experience.pointer.x * 0.4
      group.current.rotation.x = -0.12 + Math.cos(t * 0.18) * 0.08 - experience.pointer.y * 0.16
      group.current.rotation.z = Math.sin(t * 0.15) * 0.04
      const baseY = (mobile ? 1.5 : 0.55) - experience.progress * 0.5
      group.current.position.y = baseY + Math.sin(t * 0.55) * 0.09
    }
    if (pointsMat.current) {
      pointsMat.current.color.copy(palette.a)
      pointsMat.current.size = 0.07 + Math.sin(t * 2) * 0.004
    }
    if (lineMat.current) {
      lineMat.current.color.copy(palette.b)
    }
  })

  return (
    <group
      ref={group}
      position={[mobile ? 3.4 : 3.7, mobile ? 1.5 : 0.55, -3.2]}
      rotation={[0, 0.5, 0]}
      scale={mobile ? 0.78 : 1.02}
    >
      <lineSegments geometry={lineGeo}>
        <lineBasicMaterial
          ref={lineMat}
          color="#b9a6ff"
          transparent
          opacity={0.4}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </lineSegments>
      <points geometry={pointGeo}>
        <pointsMaterial
          ref={pointsMat}
          color="#6f8cff"
          size={0.07}
          map={sprite || undefined}
          transparent
          opacity={0.95}
          depthWrite={false}
          sizeAttenuation
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </points>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Cursor light + palette sync                                        */
/* ------------------------------------------------------------------ */
function PointerLight() {
  const light = useRef()
  useFrame((state, dt) => {
    if (!light.current) return
    const p = experience.pointer
    const k = Math.min(1, dt * 3)
    light.current.position.x += (p.x * 6 - light.current.position.x) * k
    light.current.position.y += (-p.y * 4 - light.current.position.y) * k
    light.current.color.copy(palette.b)
  })
  return <pointLight ref={light} position={[2, 1, 4]} intensity={26} distance={22} color="#b9a6ff" />
}

function PaletteSync() {
  useFrame((_, dt) => {
    const [a, b] = paletteFor(experience.route)
    const k = Math.min(1, dt * 1.8)
    palette.a.lerp(tmpA.set(a), k)
    palette.b.lerp(tmpB.set(b), k)
  })
  return null
}

/* ------------------------------------------------------------------ */
/* Scene + Canvas                                                     */
/* ------------------------------------------------------------------ */
function World({ mobile, sprite }) {
  return (
    <>
      <fog attach="fog" args={['#05050c', 14, 32]} />
      <ambientLight intensity={0.4} />
      <CameraRig />
      <PaletteSync />
      <PointerLight />
      <GridFloor />
      <Dust count={mobile ? 120 : 260} sprite={sprite} />
      <Orb position={[-4.8, 1.9, -7]} radius={1.5} tint="#6f8cff" drift={1} />
      <Orb position={[4.6, -0.4, -6]} radius={1.9} tint="#b9a6ff" drift={1.3} />
      <Orb position={[0.4, 3.4, -10]} radius={2.4} tint="#6fe3ff" drift={0.8} />
      <LandmarkHand sprite={sprite} mobile={mobile} />
    </>
  )
}

export default function SpatialScene({ frameloop = 'always' }) {
  const sprite = useMemo(() => makeSprite(), [])
  const mobile = typeof window !== 'undefined' && window.innerWidth < 768

  return (
    <Canvas
      frameloop={frameloop}
      dpr={mobile ? [1, 1.35] : [1, 1.7]}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      camera={{ position: [0, 0, 9], fov: 42 }}
      style={{ pointerEvents: 'none' }}
    >
      <World mobile={mobile} sprite={sprite} />
    </Canvas>
  )
}