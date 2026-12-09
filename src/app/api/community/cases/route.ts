import { NextRequest, NextResponse } from 'next/server'
import { Prisma } from '@prisma/client'
import { auth } from '@/auth'
import { prisma } from '@/lib/db/prisma'
import { communityCaseSchema } from '@/lib/validation/schemas/community'
import { authError, readJsonBody, sameOrigin } from '@/lib/auth/http'
import { checkNamedRateLimit } from '@/lib/rate-limit'
import { hashIdentifier } from '@/lib/auth/tokens'
import { filterContent } from '@/lib/content-filter'
import { requireVerifiedEmail } from '@/lib/auth/verified'

export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    const userId = session?.user?.id
    if (!userId) return authError('Sign in to report or appeal a story.', 401)
    const verificationError = requireVerifiedEmail(session)
    if (verificationError) return verificationError
    if (!sameOrigin(request)) return authError('Request could not be verified.', 403)
    const parsed = communityCaseSchema.safeParse(await readJsonBody(request))
    if (!parsed.success) return authError('Check the report or appeal details.')
    if (!(await checkNamedRateLimit('api', `community-case:${hashIdentifier(userId)}`)).allowed) return authError('Too many requests. Try again later.', 429)

    const post = await prisma.post.findUnique({ where: { id: parsed.data.postId }, select: { id: true, userId: true, status: true } })
    if (!post) return authError('Story not found.', 404)
    if (parsed.data.type === 'REPORT' && (post.userId === userId || post.status !== 'VISIBLE')) return authError('Only another visible story can be reported.', 409)
    if (parsed.data.type === 'APPEAL' && (post.userId !== userId || !['LIMITED', 'REMOVED'].includes(post.status))) return authError('Only your limited or removed story can be appealed.', 409)
    if (parsed.data.details && !filterContent(parsed.data.details).clean) return authError('Remove contact information and links from the explanation.')
    const item = await prisma.$transaction(async (tx) => {
      const openCase = await tx.communityCase.findFirst({ where: { type: parsed.data.type, postId: post.id, reporterId: userId, status: 'OPEN' }, select: { id: true } })
      if (openCase) return null
      return tx.communityCase.create({
        data: { type: parsed.data.type, reason: parsed.data.reason, details: parsed.data.details || null, reporterId: userId, postId: post.id },
        select: { id: true, type: true, status: true, createdAt: true },
      })
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })
    if (!item) return authError('You already have an open report or appeal for this story.', 409)
    return NextResponse.json({ case: item, message: parsed.data.type === 'REPORT' ? 'Report submitted for review.' : 'Appeal submitted for review.' }, { status: 201, headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034') return authError('You already have an open report or appeal for this story.', 409)
    console.error('[community/cases] Submission failed', error)
    return authError('Unable to submit this request right now.', 503)
  }
}
