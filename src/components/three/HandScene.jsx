import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import HandModel from './HandModel.jsx'

/** Soft round sprite used for the drifting particles. */
function useSprite() {
  return useMemo(() => {
    if (typeof document === 'undefined') return null
    const size = 64
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    const ctx = canvas.getContext('2d')
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.35, 'rgba(190,175,255,0.7)')
    g.addColorStop(1, 'rgba(120,100,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, size, size)
    const tex = new THREE.CanvasTexture(canvas)
    tex.needsUpdate = true
    return tex
  }, [])
}

function Particles({ count = 150, sprite }) {
  const ref = useRef()
  const geo = useMemo(() => {
    const positions = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 7
      positions[i * 3 + 1] = (Math.random() - 0.5) * 6
      positions[i * 3 + 2] = (Math.random() - 0.5) * 4 - 0.5
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    return g
  }, [count])

  useFrame((state) => {
    if (!ref.current) return
    const t = state.clock.elapsedTime
    ref.current.rotation.y = t * 0.02
    ref.current.rotation.x = Math.sin(t * 0.15) * 0.05
  })

  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial
        size={0.075}
        map={sprite || undefined}
        color="#8f7bff"
        transparent
        opacity={0.55}
        depthWrite={false}
        sizeAttenuation
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </points>
  )
}

function Rig({ targetCurls, interactive, parallax = 1 }) {
  const rig = useRef()
  const drag = useRef({ active: false, lastX: 0, lastY: 0, vx: 0, vy: 0, rx: 0, ry: 0 })
  const { gl } = useThree()

  useEffect(() => {
    // Pointer-driven drag with light inertia, attached once to the canvas.
    if (typeof window === 'undefined') return undefined
    const dom = gl.domElement
    const onDown = (e) => {
      drag.current.active = true
      drag.current.lastX = e.clientX
      drag.current.lastY = e.clientY
      dom.setPointerCapture?.(e.pointerId)
    }
    const onMove = (e) => {
      if (!drag.current.active) return
      const dx = e.clientX - drag.current.lastX
      const dy = e.clientY - drag.current.lastY
      drag.current.lastX = e.clientX
      drag.current.lastY = e.clientY
      drag.current.ry += dx * 0.006
      drag.current.rx += dy * 0.006
      drag.current.vx = dx * 0.006
      drag.current.vy = dy * 0.006
    }
    const onUp = (e) => {
      drag.current.active = false
      dom.releasePointerCapture?.(e.pointerId)
    }
    dom.addEventListener('pointerdown', onDown)
    dom.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    return () => {
      dom.removeEventListener('pointerdown', onDown)
      dom.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
  }, [gl])

  useFrame((state, dt) => {
    if (!rig.current) return
    const t = state.clock.elapsedTime
    const d = drag.current

    if (!d.active) {
      // Inertia decay + gentle return toward the resting orientation.
      d.ry *= 0.94
      d.rx *= 0.94
      d.ry += (0 - d.ry) * 0.01
      d.rx += (0 - d.rx) * 0.01
    }

    const px = interactive ? state.pointer.x : 0
    const py = interactive ? state.pointer.y : 0

    const targetY = 0.34 + px * 0.45 * parallax + d.ry
    const targetX = -0.06 - py * 0.28 * parallax + d.rx

    rig.current.rotation.y += (targetY - rig.current.rotation.y) * (1 - Math.pow(0.002, dt))
    rig.current.rotation.x += (targetX - rig.current.rotation.x) * (1 - Math.pow(0.002, dt))
    rig.current.rotation.z = Math.sin(t * 0.5) * 0.02
    rig.current.position.y = 0.78 + Math.sin(t * 0.9) * 0.06
  })

  return (
    <group ref={rig} scale={0.9}>
      <HandModel curls={targetCurls} />
    </group>
  )
}

export default function HandScene({ targetCurls, interactive = true, particleCount = 150 }) {
  const sprite = useSprite()
  return (
    <Canvas
      dpr={[1, 1.75]}
      shadows
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      camera={{ position: [0, 0.4, 7.4], fov: 30 }}
      style={{ touchAction: 'pan-y' }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.toneMappingExposure = 1.05
      }}
    >
      <ambientLight intensity={0.85} />
      <hemisphereLight args={['#ffffff', '#b7a6ff', 0.7]} />
      <directionalLight
        position={[4, 7, 6]}
        intensity={2.1}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0006}
      >
        <orthographicCamera attach="shadow-camera" args={[-4, 4, 4, -4, 0.1, 20]} />
      </directionalLight>
      <pointLight position={[-5, 1, 3]} intensity={24} distance={14} color="#2f4dff" />
      <pointLight position={[4, -2, -3]} intensity={18} distance={14} color="#b7a6ff" />

      <Rig targetCurls={targetCurls} interactive={interactive} />
      <Particles count={particleCount} sprite={sprite} />

      {/* Soft contact shadow — keeps the hand grounded in space. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.15, 0]} receiveShadow>
        <planeGeometry args={[16, 16]} />
        <shadowMaterial transparent opacity={0.16} color="#3a2c7a" />
      </mesh>
    </Canvas>
  )
}
