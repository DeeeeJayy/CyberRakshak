import { NextRequest, NextResponse } from 'next/server'
import { readFile, unlink } from 'node:fs/promises'
import path from 'node:path'
import { auth } from '@/auth'
import { prisma } from '@/lib/db/prisma'
import { authError, sameOrigin } from '@/lib/auth/http'
import { getCommunityImageType } from '@/lib/community/media'

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!/^[a-f0-9-]{36}$/i.test(id)) return authError('Image not found.', 404)
  const session = await auth()
  if (!session?.user?.id) return authError('Sign in to view this image.', 401)
  const media = await prisma.communityMedia.findUnique({ where: { id }, select: { userId: true, post: { select: { status: true, userId: true } } } })
  const isModerator = ['ADMIN', 'MODERATOR'].includes(session.user.role)
  if (!media || (media.post?.status !== 'VISIBLE' && media.userId !== session.user.id && media.post?.userId !== session.user.id && !isModerator)) return authError('Image not found.', 404)
  try {
    const bytes = await readFile(path.join(process.cwd(), 'uploads', 'community', id))
    const type = getCommunityImageType(bytes)
    if (!type) return authError('Image not found.', 404)
    return new NextResponse(bytes, { headers: { 'Content-Type': type, 'Content-Length': String(bytes.length), 'X-Content-Type-Options': 'nosniff', 'Cache-Control': media.post?.status === 'VISIBLE' ? 'private, max-age=3600' : 'private, no-store' } })
  } catch {
    return authError('Image not found.', 404)
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!/^[a-f0-9-]{36}$/i.test(id)) return authError('Image not found.', 404)
  const session = await auth()
  if (!session?.user?.id) return authError('Sign in to remove this image.', 401)
  if (!sameOrigin(request)) return authError('Request could not be verified.', 403)

  const removed = await prisma.communityMedia.deleteMany({ where: { id, userId: session.user.id, post: null } })
  if (!removed.count) return authError('This image is already attached to a post or is unavailable.', 404)
  try {
    await unlink(path.join(process.cwd(), 'uploads', 'community', id))
  } catch (error) {
    if (!(error instanceof Error && 'code' in error && error.code === 'ENOENT')) {
      console.error('[community/media] Removed upload could not be deleted from disk', error)
    }
  }
  return NextResponse.json({ removed: true }, { headers: { 'Cache-Control': 'no-store' } })
}
