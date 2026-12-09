import { NextRequest, NextResponse } from 'next/server'
import { getClientIp } from '@/lib/auth/ip'
import { auth } from '@/auth'
import { prisma } from '@/lib/db/prisma'
import { reactionSchema } from '@/lib/validation/schemas/community'
import { checkNamedRateLimit } from '@/lib/rate-limit'
import { TRUST_MAX, TRUST_MIN } from '@/modules/trust/engine'
import { hashIdentifier } from '@/lib/auth/tokens'
import { authError, sameOrigin, readJsonBody } from '@/lib/auth/http'
import { requireVerifiedEmail } from '@/lib/auth/verified'

export async function POST(request: NextRequest) {
  return updateReaction(request, true)
}

export async function DELETE(request: NextRequest) {
  return updateReaction(request, false)
}

async function updateReaction(request: NextRequest, selected: boolean) {
  try {
    return await createReaction(request, selected)
  } catch (error) {
    console.error('[community/reactions] Reaction request failed', error)
    return authError('Unable to save your reaction right now.', 503)
  }
}

async function createReaction(request: NextRequest, selected: boolean) {
  const session = await auth()
  const userId = session?.user?.id
  if (!userId) return authError('Sign in to react to a story.', 401)
  if (selected) {
    const verificationError = requireVerifiedEmail(session)
    if (verificationError) return verificationError
  }
  if (!sameOrigin(request)) return authError('Request could not be verified.', 403)
  const body = await readJsonBody(request)
  const parsed = reactionSchema.safeParse(body)
  if (!parsed.success) return authError('Choose a valid reaction.')

  const ip = getClientIp(request)
  const [userRate, ipRate] = await Promise.all([
    checkNamedRateLimit('reaction', `reaction:user:${hashIdentifier(userId)}`),
    checkNamedRateLimit('api', `reaction:ip:${hashIdentifier(ip)}`),
  ])
  if (!userRate.allowed || !ipRate.allowed) return authError('You are reacting too quickly. Try again shortly.', 429)

  const viewer = await prisma.user.findUnique({ where: { id: userId }, select: { trustScore: true } })
  if (!viewer) return authError('Sign in to react to a story.', 401)
  const post = await prisma.post.findFirst({
    where: {
      id: parsed.data.postId,
      // LIMITED posts are visible only to their author and moderators. Keep
      // reaction access aligned with the community feed's visibility rules.
      status: 'VISIBLE',
      userId: { not: userId },
    },
    select: { id: true },
  })
  if (!post) return authError('Story not found.', 404)

  const result = await prisma.$transaction(async (tx) => {
    const changed = selected
      ? await tx.reaction.createMany({
        data: [{ userId, postId: post.id, type: parsed.data.type }],
        skipDuplicates: true,
      })
      : await tx.reaction.deleteMany({ where: { userId, postId: post.id, type: parsed.data.type } })
    if (changed.count) {
      const currentUser = await tx.user.findUnique({ where: { id: userId }, select: { trustScore: true } })
      const trustDelta = selected ? 1 : -1
      if (currentUser) await tx.user.update({ where: { id: userId }, data: { trustScore: Math.min(TRUST_MAX, Math.max(TRUST_MIN, currentUser.trustScore + trustDelta)) } })
      await tx.platformStats.upsert({ where: { id: 1 }, create: { id: 1 }, update: { lastUpdatedAt: new Date() } })
    }
    const counts = await tx.reaction.groupBy({ by: ['type'], where: { postId: post.id }, _count: { _all: true } })
    return counts
  })
  const reactions = { SHIELD: 0, FIRE: 0, IDEA: 0, SUPPORT: 0 }
  for (const item of result) reactions[item.type] = item._count._all
  return NextResponse.json({ reactions, selected }, { headers: { 'Cache-Control': 'no-store' } })
}
