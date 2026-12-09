/**
 * Root layout — minimal shell.
 * The actual HTML structure with fonts lives in [locale]/layout.tsx.
 * This file exists to satisfy Next.js App Router requirements.
 *
 * Runtime environment validation runs from instrumentation.ts before the
 * server accepts requests, rather than during this root layout render.
 */
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: {
    template: '%s | CyberRakshak',
    default: 'CyberRakshak — साइबर रक्षक',
  },
  description:
    'Empowering people in India to recognize, understand, and defend against digital threats. पहचानें. समझें. सुरक्षित रहें.',
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
  ),
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
