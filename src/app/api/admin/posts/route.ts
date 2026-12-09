import { NextRequest, NextResponse } from 'next/server'
import { getClientIp } from '@/lib/auth/ip'
import { Prisma } from '@prisma/client'
import { auth } from '@/auth'
import { prisma } from '@/lib/db/prisma'
import { moderatePostSchema } from '@/lib/validation/schemas/admin'
import { hashIp } from '@/lib/security/audit'
import { TRUST_EVENT_WEIGHTS, TRUST_MAX, TRUST_MIN } from '@/modules/trust/engine'
import { authError, sameOrigin, readJsonBody } from '@/lib/auth/http'
import { connection } from 'next/server'
import { filterContent } from '@/lib/content-filter'

export async function GET() {
  await connection()
  try {
    const session = await auth()
    if (!session?.user?.id) return authError('Sign in required.', 401)
    if (!['ADMIN', 'MODERATOR'].includes(session.user.role)) return authError('You do not have access to moderation.', 403)
    const posts = await prisma.post.findMany({
      where: { status: { in: ['PENDING_REVIEW', 'LIMITED'] } },
      orderBy: { createdAt: 'asc' }, take: 100,
      select: { id: true, displayName: true, where: true, category: true, story: true, actionTaken: true, status: true, trustScoreSnapshot: true, createdAt: true, imageId: true, imageAlt: true },
    })
    return NextResponse.json({ posts: posts.map((post) => ({ ...post, imageUrl: post.imageId ? `/api/community/media/${post.imageId}` : null })) }, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch (error) {
    console.error('[admin/posts] Queue request failed', error)
    return authError('Unable to load the moderation queue.', 503)
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    const actorId = session?.user?.id
    if (!actorId) return authError('Sign in required.', 401)
    if (!['ADMIN', 'MODERATOR'].includes(session.user.role)) return authError('You do not have access to moderation.', 403)
    if (!sameOrigin(request)) return authError('Request could not be verified.', 403)
    const ip = getClientIp(request)
    const body = await readJsonBody(request)
    const parsed = moderatePostSchema.safeParse(body)
    if (!parsed.success) return authError('Choose a valid moderation action.')
    if ((parsed.data.moderatorNote ?? '').trim().length < 8) return authError('Add a short explanation so the author understands this moderation decision.')
    if (!filterContent(parsed.data.moderatorNote ?? '').clean) return authError('Remove personal contact details and links from the moderation explanation.')

    const result = await prisma.$transaction(async (tx) => {
      const current = await tx.post.findUnique({ where: { id: parsed.data.postId }, select: { id: true, userId: true, status: true } })
      if (!current) return null
      let trustDelta = 0
      if (parsed.data.status === 'VISIBLE') {
        const alreadyApproved = await tx.auditLog.findFirst({ where: { targetId: current.id, action: 'POST_APPROVED' }, select: { id: true } })
        if (!alreadyApproved) {
          trustDelta += TRUST_EVENT_WEIGHTS.POST_APPROVED
          await tx.auditLog.create({ data: { actorId, targetId: current.id, action: 'POST_APPROVED', resource: 'post', ipHash: hashIp(ip) } })
        }
      }
      if (parsed.data.status === 'REMOVED') {
        const alreadyPenalized = await tx.auditLog.findFirst({ where: { targetId: current.id, action: 'POST_REMOVED' }, select: { id: true } })
        if (!alreadyPenalized) {
          trustDelta += TRUST_EVENT_WEIGHTS.POST_REMOVED
          await tx.auditLog.create({ data: { actorId, targetId: current.id, action: 'POST_REMOVED', resource: 'post', ipHash: hashIp(ip) } })
        }
      }
      const post = await tx.post.update({
        where: { id: current.id },
        data: { status: parsed.data.status, moderatorNote: parsed.data.moderatorNote ?? null },
        select: { id: true, status: true },
      })
      await tx.platformStats.upsert({ where: { id: 1 }, create: { id: 1 }, update: { lastUpdatedAt: new Date() } })
      if (trustDelta) {
        const user = await tx.user.findUnique({ where: { id: current.userId }, select: { trustScore: true } })
        if (user) await tx.user.update({ where: { id: current.userId }, data: { trustScore: Math.max(TRUST_MIN, Math.min(TRUST_MAX, user.trustScore + trustDelta)) } })
      }
      await tx.auditLog.create({ data: { actorId, targetId: current.id, action: 'POST_MODERATED', resource: 'post', metadata: { from: current.status, to: post.status }, ipHash: hashIp(ip), userAgent: request.headers.get('user-agent') } })
      return post
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })
    if (!result) return authError('Story not found.', 404)
    return NextResponse.json({ post: result }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('[admin/posts] Moderation action failed', error)
    return authError('Unable to update this story right now.', 503)
  }
}
