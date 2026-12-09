import { NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/db/prisma'
import { authError } from '@/lib/auth/http'
import { getIndiaDayStart } from '@/lib/utils/format'
import { connection } from 'next/server'

export async function GET(request: Request) {
  await connection()
  try {
    return await readStats(request)
  } catch (error) {
    console.error('[community/stats] Stats request failed', error)
    return authError('Unable to load community stats right now.', 503)
  }
}

async function readStats(request: Request) {
  const session = await auth()
  if (!session?.user?.id) return authError('Sign in to view community stats.', 401)
  const startOfDay = getIndiaDayStart()
  const [actions, stories, contributors, marker] = await Promise.all([
    prisma.action.count(),
    prisma.post.count({ where: { status: 'VISIBLE' } }),
    prisma.action.groupBy({ by: ['userId'], where: { createdAt: { gte: startOfDay } } }),
    prisma.platformStats.findUnique({ where: { id: 1 }, select: { lastUpdatedAt: true } }),
  ])
  const asOf = marker?.lastUpdatedAt ?? new Date(0)
  const etag = `W/"${actions}-${stories}-${contributors.length}-${asOf.getTime()}"`
  if (request.headers.get('if-none-match') === etag) return new Response(null, { status: 304, headers: { ETag: etag, 'Cache-Control': 'private, no-cache' } })
  return NextResponse.json({
    totalActions: actions,
    communityStories: stories,
    activeContributorsToday: contributors.length,
    asOf: asOf.toISOString(),
  }, { headers: { ETag: etag, 'Cache-Control': 'private, no-cache' } })
}
