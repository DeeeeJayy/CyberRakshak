import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { env } from '@/lib/security/env'

export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin')
  if (!origin) return false
  try {
    const requestOrigin = new URL(request.url).origin
    const submittedOrigin = new URL(origin).origin
    const configuredOrigin = env.TRUSTED_ORIGIN || requestOrigin
    // Next dev may move to the next free port when 3000 is occupied. Accept
    // the actual same-origin browser request in development, but keep the
    // configured, fixed origin check in production.
    return submittedOrigin === configuredOrigin || (env.NODE_ENV !== 'production' && submittedOrigin === requestOrigin)
  } catch {
    return false
  }
}

export function getRequestLocale(request: NextRequest): 'en' | 'hi' {
  const referer = request.headers.get('referer')
  if (!referer) return 'en'
  try {
    const url = new URL(referer)
    if (url.origin !== new URL(request.url).origin) return 'en'
    return url.pathname.split('/')[1] === 'hi' ? 'hi' : 'en'
  } catch {
    return 'en'
  }
}

export async function readJsonBody(request: Request, maxBytes = 8_192): Promise<unknown | null> {
  if (!request.headers.get('content-type')?.toLowerCase().includes('application/json')) return null
  const declaredSize = Number(request.headers.get('content-length'))
  if (Number.isFinite(declaredSize) && declaredSize > maxBytes) return null
  if (!request.body) return null

  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > maxBytes) {
      await reader.cancel()
      return null
    }
    chunks.push(value)
  }
  const bytes = new Uint8Array(size)
  let offset = 0
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.byteLength
  }
  try {
    return JSON.parse(new TextDecoder().decode(bytes)) as unknown
  } catch {
    return null
  }
}

export function authError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status, headers: { 'Cache-Control': 'no-store' } })
}
