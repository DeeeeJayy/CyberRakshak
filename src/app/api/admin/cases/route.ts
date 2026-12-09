import { NextRequest, NextResponse } from 'next/server'
import { getClientIp } from '@/lib/auth/ip'
import { Prisma } from '@prisma/client'
import { auth } from '@/auth'
import { prisma } from '@/lib/db/prisma'
import { communityCaseDecisionSchema } from '@/lib/validation/schemas/community'
import { authError, readJsonBody, sameOrigin } from '@/lib/auth/http'
import { auditLog } from '@/lib/security/audit'
import { hashIp } from '@/lib/security/audit'
import { filterContent } from '@/lib/content-filter'
import { TRUST_EVENT_WEIGHTS, TRUST_MAX, TRUST_MIN } from '@/modules/trust/engine'

export async function GET() {
  try {
    const session = await auth()
    if (!session?.user?.id) return authError('Sign in required.', 401)
    if (!['ADMIN', 'MODERATOR'].includes(session.user.role)) return authError('You do not have access to moderation.', 403)
    const cases = await prisma.communityCase.findMany({
      where: { status: 'OPEN' }, orderBy: { createdAt: 'asc' }, take: 100,
      select: { id: true, type: true, reason: true, details: true, createdAt: true, reporterId: true, post: { select: { id: true, displayName: true, story: true, status: true, userId: true } } },
    })
    return NextResponse.json({ cases }, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch (error) {
    console.error('[admin/cases] Queue load failed', error)
    return authError('Unable to load reports and appeals.', 503)
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    const actorId = session?.user?.id
    if (!actorId) return authError('Sign in required.', 401)
    if (!['ADMIN', 'MODERATOR'].includes(session.user.role)) return authError('You do not have access to moderation.', 403)
    if (!sameOrigin(request)) return authError('Request could not be verified.', 403)
    const parsed = communityCaseDecisionSchema.safeParse(await readJsonBody(request))
    if (!parsed.success) return authError('Provide a clear moderation decision and explanation.')
    if (!filterContent(parsed.data.decisionNote).clean) return authError('Remove personal contact details and links from the explanation.')
    const ip = getClientIp(request)

    const result = await prisma.$transaction(async (tx) => {
      const item = await tx.communityCase.findUnique({ where: { id: parsed.data.caseId }, include: { post: { select: { id: true, status: true, userId: true } } } })
      if (!item || item.status !== 'OPEN') return null
      const updated = await tx.communityCase.update({
        where: { id: item.id }, data: { status: parsed.data.status, decisionNote: parsed.data.decisionNote },
        select: { id: true, status: true, type: true },
      })
      if (item.type === 'APPEAL' || parsed.data.status === 'ACTIONED') {
        await tx.post.update({ where: { id: item.postId }, data: {
          ...(item.type === 'APPEAL' && parsed.data.status === 'ACTIONED' ? { status: 'VISIBLE' } : {}),
          ...(item.type === 'REPORT' && parsed.data.status === 'ACTIONED' ? { status: 'REMOVED' } : {}),
          moderatorNote: parsed.data.decisionNote,
        } })
        await tx.platformStats.upsert({ where: { id: 1 }, create: { id: 1 }, update: { lastUpdatedAt: new Date() } })
      }
      if (item.type === 'REPORT' && parsed.data.status === 'ACTIONED') {
        const priorRemoval = await tx.auditLog.findFirst({ where: { targetId: item.postId, action: 'POST_REMOVED' }, select: { id: true } })
        if (!priorRemoval) {
          await tx.auditLog.create({ data: { actorId, targetId: item.postId, action: 'POST_REMOVED', resource: 'post', ipHash: hashIp(ip) } })
          const author = await tx.user.findUnique({ where: { id: item.post.userId }, select: { trustScore: true } })
          if (author) await tx.user.update({ where: { id: item.post.userId }, data: {
            trustScore: Math.min(TRUST_MAX, Math.max(TRUST_MIN, author.trustScore + TRUST_EVENT_WEIGHTS.POST_REMOVED)),
          } })
        }
      }
      await tx.auditLog.create({ data: { actorId, targetId: item.postId, action: item.type === 'REPORT' ? 'POST_REPORT_REVIEWED' : 'POST_APPEAL_REVIEWED', resource: 'post', metadata: { caseId: item.id, status: parsed.data.status }, ipHash: hashIp(ip) } })
      return updated
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })
    if (!result) return authError('This case is already closed or no longer exists.', 409)
    await auditLog({ actorId, targetId: result.id, action: 'COMMUNITY_CASE_DECIDED', resource: 'community_case', metadata: { type: result.type, status: result.status } })
    return NextResponse.json({ case: result }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('[admin/cases] Decision failed', error)
    return authError('Unable to save this decision right now.', 503)
  }
}
