import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/db/prisma'
import { authError, readJsonBody, sameOrigin } from '@/lib/auth/http'
import { getIndiaDayStart } from '@/lib/utils/format'
import { TRUST_MAX, TRUST_MIN } from '@/modules/trust/engine'

export async function DELETE(request: NextRequest) {
  try {
    const session = await auth()
    const userId = session?.user?.id
    if (!userId) return authError('Sign in required.', 401)
    if (!sameOrigin(request)) return authError('Request could not be verified.', 403)
    const body = await readJsonBody(request)
    const activityId = typeof body === 'object' && body !== null && 'activityId' in body && typeof body.activityId === 'string' ? body.activityId : ''
    if (!/^[a-zA-Z0-9_-]{8,64}$/.test(activityId)) return authError('Activity not found.', 404)
    const removed = await prisma.$transaction(async (tx) => {
      const action = await tx.action.findFirst({ where: { id: activityId, userId }, select: { id: true, type: true, createdAt: true } })
      if (!action) return false
      await tx.action.delete({ where: { id: action.id } })
      const actionDay = getIndiaDayStart(action.createdAt)
      const nextActionDay = new Date(actionDay.getTime() + 24 * 60 * 60 * 1000)
      await tx.userActivity.deleteMany({
        where: {
          userId,
          type: 'ACTION_RECORDED',
          createdAt: { gte: actionDay, lt: nextActionDay },
          metadata: { path: ['actionType'], equals: action.type },
        },
      })
      const remaining = await tx.action.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, select: { createdAt: true } })
      const user = await tx.user.findUnique({ where: { id: userId }, select: { trustScore: true } })
      const currentStreak = calculateStreak(remaining.map((item) => item.createdAt))
      if (user) await tx.user.update({ where: { id: userId }, data: {
        actionCount: remaining.length,
        protectionScore: Math.min(100, remaining.length * 2),
        streak: currentStreak,
        trustScore: Math.min(TRUST_MAX, Math.max(TRUST_MIN, user.trustScore - 2)),
      } })
      await tx.platformStats.upsert({ where: { id: 1 }, create: { id: 1 }, update: { lastUpdatedAt: new Date() } })
      return true
    }, { isolationLevel: 'Serializable' })
    if (!removed) return authError('Activity not found.', 404)
    return NextResponse.json({ deleted: true }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('[user/activity] Activity deletion failed', error)
    return authError('Unable to remove this activity right now.', 503)
  }
}

function calculateStreak(actionDates: Date[]): number {
  if (!actionDates.length) return 0
  const today = getIndiaDayStart()
  const latestDay = getIndiaDayStart(actionDates[0])
  const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000)
  if (latestDay.getTime() !== today.getTime() && latestDay.getTime() !== yesterday.getTime()) return 0

  const uniqueDays = [...new Set(actionDates.map((date) => getIndiaDayStart(date).getTime()))]
  let expectedDay = latestDay.getTime()
  let streak = 0
  for (const day of uniqueDays) {
    if (day !== expectedDay) break
    streak += 1
    expectedDay -= 24 * 60 * 60 * 1000
  }
  return streak
}
