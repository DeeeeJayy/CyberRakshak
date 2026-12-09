import { NextRequest, NextResponse } from 'next/server'
import { getClientIp } from '@/lib/auth/ip'
import { Prisma } from '@prisma/client'
import { auth } from '@/auth'
import { prisma } from '@/lib/db/prisma'
import { postShareSchema } from '@/lib/validation/schemas/community'
import { checkNamedRateLimit } from '@/lib/rate-limit'
import { hashIdentifier } from '@/lib/auth/tokens'
import { auditLog } from '@/lib/security/audit'
import { authError, readJsonBody, sameOrigin } from '@/lib/auth/http'
import { requireVerifiedEmail } from '@/lib/auth/verified'

export async function POST(request: NextRequest) {
  return updateShare(request, true)
}

export async function DELETE(request: NextRequest) {
  return updateShare(request, false)
}

async function updateShare(request: NextRequest, shouldShare: boolean) {
  try {
    const session = await auth()
    const userId = session?.user?.id
    if (!userId) return authError('Sign in to reshare a story.', 401)
    if (shouldShare) {
      const verificationError = requireVerifiedEmail(session)
      if (verificationError) return verificationError
    }
    if (!sameOrigin(request)) return authError('Request could not be verified.', 403)

    const body = await readJsonBody(request)
    const parsed = postShareSchema.safeParse(body)
    if (!parsed.success) return authError('Choose a valid story to reshare.')

    if (shouldShare) {
      const post = await prisma.post.findFirst({
        where: { id: parsed.data.postId, status: 'VISIBLE', userId: { not: userId } },
        select: { id: true },
      })
      if (!post) return authError('Story not found.', 404)
      const ip = getClientIp(request)
      const [userLimit, ipLimit] = await Promise.all([
        checkNamedRateLimit('reaction', `reshare:user:${hashIdentifier(userId)}`),
        checkNamedRateLimit('api', `reshare:ip:${hashIdentifier(ip)}`),
      ])
      if (!userLimit.allowed || !ipLimit.allowed) return authError('You are resharing too quickly. Try again shortly.', 429)

      let created = false
      try {
        await prisma.$transaction(async (tx) => {
          await tx.postShare.create({ data: { userId, postId: post.id } })
          await tx.userActivity.create({ data: { userId, type: 'POST_RESHARED', metadata: { postId: post.id } } })
          await tx.platformStats.upsert({ where: { id: 1 }, create: { id: 1 }, update: { lastUpdatedAt: new Date() } })
        })
        created = true
      } catch (error) {
        if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') throw error
      }
      if (created) await auditLog({ actorId: userId, targetId: post.id, action: 'POST_RESHARED', resource: 'post', ipHash: ip })
    } else {
      await prisma.$transaction(async (tx) => {
        const removed = await tx.postShare.deleteMany({ where: { userId, postId: parsed.data.postId } })
        if (removed.count) {
          await tx.userActivity.create({ data: { userId, type: 'POST_UNRESHARED', metadata: { postId: parsed.data.postId } } })
          await tx.platformStats.upsert({ where: { id: 1 }, create: { id: 1 }, update: { lastUpdatedAt: new Date() } })
        }
      })
    }

    const [shareCount, viewerShared] = await Promise.all([
      prisma.postShare.count({ where: { postId: parsed.data.postId } }),
      prisma.postShare.findUnique({ where: { userId_postId: { userId, postId: parsed.data.postId } }, select: { id: true } }),
    ])
    return NextResponse.json({ shareCount, shared: Boolean(viewerShared) }, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch (error) {
    console.error('[community/shares] Reshare request failed', error)
    return authError('Unable to update your reshare right now.', 503)
  }
}
