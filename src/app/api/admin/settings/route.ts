import { auth } from '@/auth'
import { env } from '@/lib/security/env'
import { authError } from '@/lib/auth/http'
import { connection } from 'next/server'
import { prisma } from '@/lib/db/prisma'

export async function GET() {
  await connection()
  try {
    const session = await auth()
    if (!session?.user?.id) return authError('Sign in required.', 401)
    if (session.user.role !== 'ADMIN') return authError('Administrator access required.', 403)
    const now = Date.now()
    const since = new Date(now - 30 * 24 * 60 * 60 * 1000)
    const [openCaseCount, oldestOpenCase, resolvedCases, emailFailureCount, latestEmailFailure] = await Promise.all([
      prisma.communityCase.count({ where: { status: 'OPEN' } }),
      prisma.communityCase.findFirst({ where: { status: 'OPEN' }, orderBy: { createdAt: 'asc' }, select: { createdAt: true } }),
      prisma.communityCase.findMany({ where: { status: { not: 'OPEN' }, updatedAt: { gte: since } }, orderBy: { updatedAt: 'desc' }, take: 1000, select: { createdAt: true, updatedAt: true } }),
      prisma.auditLog.count({ where: { action: { in: ['EMAIL_DELIVERY_FAILED', 'EMAIL_DELIVERY_UNAVAILABLE'] }, createdAt: { gte: since } } }),
      prisma.auditLog.findFirst({ where: { action: { in: ['EMAIL_DELIVERY_FAILED', 'EMAIL_DELIVERY_UNAVAILABLE'] } }, orderBy: { createdAt: 'desc' }, select: { createdAt: true } }),
    ])
    const averageModerationHours30d = resolvedCases.length
      ? Math.round(resolvedCases.reduce((total, item) => total + Math.max(0, item.updatedAt.getTime() - item.createdAt.getTime()), 0) / resolvedCases.length / 3_600_000 * 10) / 10
      : null
    return Response.json({ settings: {
      dataRegion: env.DATA_REGION,
      defaultLocale: env.DEFAULT_LOCALE,
      supportedLocales: env.SUPPORTED_LOCALES.split(','),
      dailyActionLimit: env.DAILY_ACTION_LIMIT,
      maxPostsPerDay: env.MAX_POSTS_PER_DAY,
      emailDeliveryAvailable: Boolean(env.RESEND_API_KEY && env.EMAIL_FROM),
      rateLimitStore: env.UPSTASH_REDIS_REST_URL ? 'upstash-redis' : 'process-memory',
      openModerationCases: openCaseCount,
      oldestOpenCaseAt: oldestOpenCase?.createdAt.toISOString() ?? null,
      averageModerationHours30d,
      resolvedCases30d: resolvedCases.length,
      emailDeliveryFailures30d: emailFailureCount,
      lastEmailFailureAt: latestEmailFailure?.createdAt.toISOString() ?? null,
    } }, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch (error) {
    console.error('[admin/settings] Settings request failed', error)
    return authError('Unable to load platform settings.', 503)
  }
}
