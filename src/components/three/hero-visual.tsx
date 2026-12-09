'use client'

import dynamic from 'next/dynamic'
import { ShieldFallback } from './shield-fallback'

const ShieldCanvas = dynamic(() => import('./shield-canvas').then((module) => module.ShieldCanvas), {
  ssr: false,
  loading: () => <ShieldFallback />,
})

export function HeroVisual() {
  return <ShieldCanvas />
}
