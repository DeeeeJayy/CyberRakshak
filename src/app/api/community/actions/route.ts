import { NextRequest, NextResponse } from 'next/server'
import { getClientIp } from '@/lib/auth/ip'
import { auth } from '@/auth'
import { prisma } from '@/lib/db/prisma'
import { createActionSchema } from '@/lib/validation/schemas/community'
import { checkNamedRateLimit } from '@/lib/rate-limit'
import { auditLog } from '@/lib/security/audit'
import { hashIdentifier } from '@/lib/auth/tokens'
import { TRUST_MAX, TRUST_MIN } from '@/modules/trust/engine'
import { env } from '@/lib/security/env'
import { authError, sameOrigin, readJsonBody } from '@/lib/auth/http'
import { getIndiaDayStart } from '@/lib/utils/format'
import { requireVerifiedEmail } from '@/lib/auth/verified'

export async function POST(request: NextRequest) {
  try {
    return await recordAction(request)
  } catch (error) {
    console.error('[community/actions] Action request failed', error)
    return authError('Unable to record this action right now.', 503)
  }
}

async function recordAction(request: NextRequest) {
  const session = await auth()
  const userId = session?.user?.id
  if (!userId) return authError('Sign in to record a safety action.', 401)
  const verificationError = requireVerifiedEmail(session)
  if (verificationError) return verificationError
  if (!sameOrigin(request)) return authError('Request could not be verified.', 403)

  const body = await readJsonBody(request)
  const parsed = createActionSchema.safeParse(body)
  if (!parsed.success) return authError('Choose a valid safety action.')

  const ip = getClientIp(request)
  const [userRate, ipRate] = await Promise.all([
    checkNamedRateLimit('api', `action:user:${hashIdentifier(userId)}`),
    checkNamedRateLimit('api', `action:ip:${hashIdentifier(ip)}`),
  ])
  if (!userRate.allowed || !ipRate.allowed) {
    await applyRateLimitPenalty(userId)
    return authError('Too many requests. Try again later.', 429)
  }

  const startOfDay = getIndiaDayStart()

  try {
    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({ where: { id: userId }, select: { trustScore: true, protectionScore: true, streak: true } })
      if (!user) return { kind: 'missing' as const }
      const duplicate = await tx.action.findFirst({
        where: { userId, type: parsed.data.type, createdAt: { gte: startOfDay } },
        select: { id: true },
      })
      if (duplicate) return { kind: 'duplicate' as const }
      const todayCount = await tx.action.count({ where: { userId, createdAt: { gte: startOfDay } } })
      if (todayCount >= env.DAILY_ACTION_LIMIT) return { kind: 'limit' as const }
      const latestAction = await tx.action.findFirst({ where: { userId }, orderBy: { createdAt: 'desc' }, select: { createdAt: true } })
      const created = await tx.action.create({ data: { userId, type: parsed.data.type } })
      const latestDayStart = latestAction ? getIndiaDayStart(latestAction.createdAt) : null
      const yesterdayStart = new Date(startOfDay.getTime() - 24 * 60 * 60 * 1000)
      const streak = latestDayStart?.getTime() === startOfDay.getTime()
        ? Math.max(1, user.streak)
        : latestDayStart?.getTime() === yesterdayStart.getTime()
          ? Math.max(2, user.streak + 1)
          : 1
      await tx.user.update({ where: { id: userId }, data: {
        actionCount: { increment: 1 }, protectionScore: Math.min(100, user.protectionScore + 2), streak,
        trustScore: Math.min(TRUST_MAX, Math.max(TRUST_MIN, user.trustScore + 2)),
      } })
      await tx.userActivity.create({ data: { userId, type: 'ACTION_RECORDED', metadata: { actionType: parsed.data.type } } })
      await tx.platformStats.upsert({ where: { id: 1 }, create: { id: 1 }, update: { lastUpdatedAt: new Date() } })
      return { kind: 'created' as const, action: created }
    }, { isolationLevel: 'Serializable' })

    if (result.kind === 'missing') return authError('Sign in to record a safety action.', 401)
    if (result.kind === 'limit') {
      await applyRateLimitPenalty(userId)
      return authError('You have reached today’s action limit. Try again tomorrow.', 429)
    }
    if (result.kind === 'duplicate') return authError('You have already recorded this action today.', 409)
    const action = result.action
    await auditLog({ actorId: userId, action: 'ACTION_RECORDED', resource: 'action', metadata: { type: parsed.data.type }, ipHash: ip })
    return NextResponse.json({ id: action.id, type: action.type, createdAt: action.createdAt }, { status: 201, headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('[community/actions] Action record failed', error)
    return authError('Unable to record this action right now.', 503)
  }
}

async function applyRateLimitPenalty(userId: string) {
  await prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({ where: { id: userId }, select: { trustScore: true } })
    if (user) await tx.user.update({ where: { id: userId }, data: { trustScore: Math.max(TRUST_MIN, user.trustScore - 5) } })
  })
}
