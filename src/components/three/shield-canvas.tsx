'use client'

import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { Canvas, useFrame, type ThreeEvent } from '@react-three/fiber'
import { useReducedMotion } from 'framer-motion'
import * as THREE from 'three'
import { ShieldFallback } from './shield-fallback'

export function ShieldCanvas() {
  const host = useRef<HTMLDivElement>(null)
  const rotationGroup = useRef<THREE.Group | null>(null)
  const reducedMotion = useReducedMotion()
  const [active, setActive] = useState(false)
  const [quality] = useState(() => {
    if (typeof window === 'undefined') return { particles: 18, dpr: 1 as number | [number, number] }
    const lowPower = window.matchMedia('(max-width: 640px), (pointer: coarse)').matches || (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true
    return lowPower ? { particles: 16, dpr: 1 as number | [number, number] } : { particles: 42, dpr: [1, 1.35] as [number, number] }
  })

  useEffect(() => {
    const node = host.current
    if (!node || reducedMotion) {
      setActive(false)
      return
    }
    const observer = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting && document.visibilityState === 'visible'), { threshold: 0.05 })
    const onVisibility = () => setActive(document.visibilityState === 'visible' && node.getBoundingClientRect().bottom > 0 && node.getBoundingClientRect().top < window.innerHeight)
    observer.observe(node)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [reducedMotion])

  function onKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const group = rotationGroup.current
    if (!group) return
    const turn = 0.12
    if (event.key === 'ArrowLeft') group.rotation.y -= turn
    else if (event.key === 'ArrowRight') group.rotation.y += turn
    else if (event.key === 'ArrowUp') group.rotation.x = THREE.MathUtils.clamp(group.rotation.x - turn, -0.5, 0.5)
    else if (event.key === 'ArrowDown') group.rotation.x = THREE.MathUtils.clamp(group.rotation.x + turn, -0.5, 0.5)
    else return
    event.preventDefault()
  }

  return <div ref={host} onKeyDown={onKeyDown} tabIndex={active && !reducedMotion ? 0 : -1} className="relative mx-auto aspect-square w-[min(82vw,480px)] max-w-[480px] cursor-grab touch-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF6821] sm:w-full" role="group" aria-label="Interactive digital shield. Drag to rotate or use the arrow keys.">
    {active && !reducedMotion ? <Canvas
      dpr={quality.dpr}
      camera={{ position: [0, 0, 4.2], fov: 42 }}
      gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
      fallback={<ShieldFallback />}
      aria-hidden="true"
    >
      <ambientLight intensity={1.1} />
      <pointLight position={[2, 2, 3]} intensity={14} color="#FF6821" />
      <pointLight position={[-2, -1, 1]} intensity={8} color="#076033" />
      <ShieldCore particleCount={quality.particles} groupRef={rotationGroup} hostRef={host} />
      <ThreatField />
    </Canvas> : <ShieldFallback />}
    <p className="pointer-events-none absolute bottom-[7%] left-1/2 -translate-x-1/2 rounded-full border border-white/10 bg-[#07038D]/65 px-3 py-1 text-center text-[10px] uppercase tracking-[.16em] text-slate-300">Recognize · Understand · Protect</p>
  </div>
}

function ShieldCore({ particleCount, groupRef, hostRef }: { particleCount: number; groupRef: { current: THREE.Group | null }; hostRef: { current: HTMLDivElement | null } }) {
  const activePointerId = useRef<number | null>(null)
  const lastPointer = useRef({ x: 0, y: 0 })
  const points = useMemo(() => Array.from({ length: particleCount }, (_, index) => {
    const angle = index * 2.399963
    const radius = 1.35 + (index % 7) * 0.11
    return [Math.cos(angle) * radius, Math.sin(angle * 1.31) * radius, Math.sin(angle * 0.7) * 0.32] as const
  }), [particleCount])
  const shape = useMemo(() => {
    const path = new THREE.Shape()
    path.moveTo(0, 1.05)
    path.lineTo(0.82, 0.72)
    path.lineTo(0.7, -0.18)
    path.quadraticCurveTo(0.58, -0.76, 0, -1.08)
    path.quadraticCurveTo(-0.58, -0.76, -0.7, -0.18)
    path.lineTo(-0.82, 0.72)
    path.closePath()
    return new THREE.ExtrudeGeometry(path, { depth: 0.12, bevelEnabled: true, bevelSegments: 3, bevelSize: 0.035, bevelThickness: 0.04 })
  }, [])

  useFrame((_, delta) => {
    if (groupRef.current && activePointerId.current === null) groupRef.current.rotation.y += delta * 0.16
  })

  function startDrag(event: ThreeEvent<PointerEvent>) {
    if (event.button !== 0) return
    event.stopPropagation()
    activePointerId.current = event.pointerId
    lastPointer.current = { x: event.clientX, y: event.clientY }
    const pointerTarget = event.target as (EventTarget & { setPointerCapture?: (pointerId: number) => void }) | null
    pointerTarget?.setPointerCapture?.(event.pointerId)
    if (hostRef.current) hostRef.current.style.cursor = 'grabbing'
  }

  function drag(event: ThreeEvent<PointerEvent>) {
    if (activePointerId.current !== event.pointerId || !groupRef.current) return
    event.stopPropagation()
    const deltaX = event.clientX - lastPointer.current.x
    const deltaY = event.clientY - lastPointer.current.y
    groupRef.current.rotation.y += deltaX * 0.012
    groupRef.current.rotation.x = THREE.MathUtils.clamp(groupRef.current.rotation.x + deltaY * 0.009, -0.5, 0.5)
    lastPointer.current = { x: event.clientX, y: event.clientY }
  }

  function stopDrag(event: ThreeEvent<PointerEvent>) {
    if (activePointerId.current !== event.pointerId) return
    event.stopPropagation()
    activePointerId.current = null
    if (hostRef.current) hostRef.current.style.cursor = 'grab'
  }

  return <group ref={groupRef} onPointerDown={startDrag} onPointerMove={drag} onPointerUp={stopDrag} onPointerCancel={stopDrag}>
    <mesh geometry={shape} position={[0, 0, -0.06]}>
      <meshPhysicalMaterial color="#FF6821" emissive="#FF6821" emissiveIntensity={0.14} metalness={0.04} roughness={0.12} transmission={0.68} thickness={0.32} ior={1.24} clearcoat={1} clearcoatRoughness={0.1} transparent opacity={0.3} side={THREE.DoubleSide} />
    </mesh>
    <mesh position={[0, 0, 0.04]}>
      <torusGeometry args={[1.28, 0.008, 8, 100]} />
      <meshBasicMaterial color="#FF6821" transparent opacity={0.75} />
    </mesh>
    <mesh position={[0, 0, 0.035]}><torusGeometry args={[1.31, 0.008, 8, 100]} /><meshBasicMaterial color="#FFFFFF" transparent opacity={0.65} /></mesh>
    <mesh position={[0, 0, 0.03]}><torusGeometry args={[1.34, 0.008, 8, 100]} /><meshBasicMaterial color="#076033" transparent opacity={0.7} /></mesh>
    <Chakra />
    <Chakra back />
    {points.map((position, index) => <mesh key={index} position={position}>
      <sphereGeometry args={[index % 9 === 0 ? 0.024 : 0.012, 8, 8]} />
      <meshBasicMaterial color={index % 9 === 0 ? '#FF6821' : '#FFFFFF'} transparent opacity={0.8} />
    </mesh>)}
  </group>
}

function Chakra({ back = false }: { back?: boolean }) {
  return <group position={[0, 0, back ? -0.13 : 0.13]} rotation={back ? [0, Math.PI, 0] : [0, 0, 0]}>
    <mesh position={[0, 0, -0.012]}><circleGeometry args={[0.53, 64]} /><meshBasicMaterial color="#FFFFFF" transparent opacity={0.94} /></mesh>
    <mesh><torusGeometry args={[0.47, 0.022, 8, 48]} /><meshBasicMaterial color="#07038D" /></mesh>
    {Array.from({ length: 24 }, (_, index) => <group key={index} rotation={[0, 0, index * Math.PI / 12]}>
      <mesh position={[0, 0.22, 0.005]}><boxGeometry args={[0.018, 0.44, 0.01]} /><meshBasicMaterial color="#07038D" /></mesh>
    </group>)}
    <mesh position={[0, 0, 0.012]}><circleGeometry args={[0.055, 24]} /><meshBasicMaterial color="#07038D" /></mesh>
  </group>
}

function ThreatField() {
  const group = useRef<THREE.Group>(null)
  useFrame((state) => {
    if (!group.current) return
    const time = state.clock.elapsedTime
    group.current.children.forEach((node, index) => {
      const progress = (time * 0.08 + index * 0.25) % 1
      const radius = 2.05 - progress * 0.72
      const angle = index * Math.PI / 2 + time * 0.12
      node.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, 0.18)
      const pulse = Math.sin(progress * Math.PI)
      node.scale.setScalar(0.7 + pulse * 0.6)
    })
  })
  return <group ref={group}>{Array.from({ length: 4 }, (_, index) => <mesh key={index}><icosahedronGeometry args={[0.035, 0]} /><meshBasicMaterial color="#FF6821" /></mesh>)}</group>
}
