import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/db/prisma'
import { authError, readJsonBody, sameOrigin } from '@/lib/auth/http'
import { requireVerifiedEmail } from '@/lib/auth/verified'
import { postShareSchema } from '@/lib/validation/schemas/community'

export async function POST(request: NextRequest) {
  return updateBookmark(request, true)
}

export async function DELETE(request: NextRequest) {
  return updateBookmark(request, false)
}

async function updateBookmark(request: NextRequest, shouldSave: boolean) {
  try {
    const session = await auth()
    const userId = session?.user?.id
    if (!userId) return authError('Sign in to save community stories.', 401)
    if (shouldSave) {
      const verificationError = requireVerifiedEmail(session)
      if (verificationError) return verificationError
    }
    if (!sameOrigin(request)) return authError('Request could not be verified.', 403)
    const parsed = postShareSchema.safeParse(await readJsonBody(request))
    if (!parsed.success) return authError('Choose a valid story to save.')

    const post = await prisma.post.findFirst({
      where: { id: parsed.data.postId, OR: [{ status: 'VISIBLE' }, { userId, status: { in: ['LIMITED', 'REMOVED'] } }] },
      select: { id: true },
    })
    if (!post) return authError('Story not found.', 404)

    if (shouldSave) {
      await prisma.postBookmark.upsert({
        where: { userId_postId: { userId, postId: post.id } },
        create: { userId, postId: post.id },
        update: {},
      })
    } else {
      await prisma.postBookmark.deleteMany({ where: { userId, postId: post.id } })
    }
    return NextResponse.json({ saved: shouldSave }, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch (error) {
    console.error('[community/bookmarks] Bookmark update failed', error)
    return authError('Unable to update your saved stories right now.', 503)
  }
}
