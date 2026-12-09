'use client'

import { useEffect, useRef } from 'react'

/** Decorative saffron, white, and green pointer halo for fine-pointer devices. */
export function CursorGlow() {
  const glowRef = useRef<HTMLDivElement>(null)
  const particlesRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const glow = glowRef.current
    const particles = particlesRef.current
    if (!glow || !particles) return

    let frame = 0
    let x = 0
    let y = 0
    let lastParticleAt = 0
    const onPointerMove = (event: PointerEvent) => {
      // Touch interactions should not leave a decorative halo behind, but do
      // not rely on the primary-pointer media query: hybrid laptops often
      // report "coarse" even while a mouse is connected.
      if (event.pointerType === 'touch') return
      x = event.clientX
      y = event.clientY
      if (frame) cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        glow.style.transform = `translate3d(${x}px, ${y}px, 0)`
        glow.classList.add('is-visible')
      })
      const now = performance.now()
      // A compact tricolour trail, visible at normal viewing distance without
      // filling the screen with particles.
      if (now - lastParticleAt > 110) {
        lastParticleAt = now
        const burst = document.createElement('span')
        burst.className = 'cursor-particle-burst'
        burst.setAttribute('aria-hidden', 'true')
        burst.style.left = `${x}px`
        burst.style.top = `${y}px`
        for (let index = 0; index < 9; index += 1) {
          const particle = document.createElement('span')
          particle.className = `cursor-particle cursor-particle-${Math.floor(index / 3)}${index === 4 ? ' cursor-particle-chakra' : ''}`
          particle.style.left = `${(index % 3) * 6 - 6}px`
          particle.style.top = `${Math.floor(index / 3) * 6 - 6}px`
          burst.appendChild(particle)
        }
        burst.firstElementChild?.addEventListener('animationend', () => burst.remove(), { once: true })
        particles.appendChild(burst)
      }
    }
    const hide = () => glow.classList.remove('is-visible')

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    document.addEventListener('pointerleave', hide)
    return () => {
      window.removeEventListener('pointermove', onPointerMove)
      document.removeEventListener('pointerleave', hide)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])

  return <>
    <div ref={glowRef} className="cursor-glow" aria-hidden="true" />
    <div ref={particlesRef} className="cursor-particle-layer" aria-hidden="true" />
  </>
}
