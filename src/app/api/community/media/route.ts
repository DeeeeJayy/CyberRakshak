import { NextRequest, NextResponse } from 'next/server'
import { randomUUID } from 'node:crypto'
import { mkdir, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { auth } from '@/auth'
import { prisma } from '@/lib/db/prisma'
import { authError, sameOrigin } from '@/lib/auth/http'
import { requireVerifiedEmail } from '@/lib/auth/verified'
import { checkRateLimit } from '@/lib/rate-limit'
import { hashIdentifier } from '@/lib/auth/tokens'
import { getCommunityImageType } from '@/lib/community/media'

const MAX_IMAGE_SIZE = 5 * 1024 * 1024
const contentTypes = ['image/jpeg', 'image/png', 'image/webp'] as const

async function readImageBody(request: Request): Promise<Uint8Array | null> {
  if (!request.body) return null
  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > MAX_IMAGE_SIZE) {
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
  return bytes
}

export async function POST(request: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return authError('Sign in to upload an image.', 401)
  const verificationError = requireVerifiedEmail(session)
  if (verificationError) return verificationError
  if (!sameOrigin(request)) return authError('Request could not be verified.', 403)
  const rate = await checkRateLimit(`media:user:${hashIdentifier(session.user.id)}`, { limit: 10, windowMs: 60 * 60 * 1000 })
  if (!rate.allowed) return authError('You have uploaded several images recently. Try again later.', 429)
  const declaredSize = Number(request.headers.get('content-length'))
  if (Number.isFinite(declaredSize) && declaredSize > MAX_IMAGE_SIZE) return authError('Images must be 5 MB or smaller.', 413)
  const bytes = await readImageBody(request)
  if (!bytes) return authError('Images must be 5 MB or smaller.', 413)
  if (!bytes.length) return authError('Choose an image to upload.')
  const type = getCommunityImageType(bytes)
  if (!type || !contentTypes.includes(type)) return authError('Choose a JPEG, PNG, or WebP image.')
  const id = randomUUID()
  const directory = path.join(process.cwd(), 'uploads', 'community')
  try {
    await mkdir(directory, { recursive: true })
    await writeFile(path.join(directory, id), bytes, { flag: 'wx', mode: 0o640 })
    await prisma.communityMedia.create({ data: { id, userId: session.user.id } })
    return NextResponse.json({ imageId: id }, { status: 201, headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    await unlink(path.join(directory, id)).catch(() => undefined)
    console.error('[community/media] Image upload failed', error)
    return authError('Unable to save this image right now.', 503)
  }
}
