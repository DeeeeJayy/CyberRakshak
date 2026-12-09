import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/db/prisma'
import { updateProfileSchema } from '@/lib/validation/schemas/user'
import { filterContent } from '@/lib/content-filter'
import { auditLog } from '@/lib/security/audit'
import { authError, sameOrigin, readJsonBody } from '@/lib/auth/http'
import { connection } from 'next/server'

export async function GET() {
  await connection()
  try {
    const session = await auth()
    const userId = session?.user?.id
    if (!userId) return authError('Sign in required.', 401)
    const [user, profile, actions, posts, shares, bookmarks, topicFollows, postCount, actionCount, bookmarkCount] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId }, select: { username: true, email: true, emailVerified: true, createdAt: true } }),
      prisma.userProfile.findUnique({ where: { userId }, select: { preferredLanguage: true, state: true, ageBand: true, userType: true, bio: true } }),
      prisma.action.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 20, select: { id: true, type: true, createdAt: true } }),
      prisma.post.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 20, select: { id: true, category: true, story: true, actionTaken: true, imageId: true, imageAlt: true, status: true, moderatorNote: true, createdAt: true } }),
      prisma.postShare.findMany({ where: { userId, post: { status: 'VISIBLE' } }, orderBy: { createdAt: 'desc' }, take: 20, select: { id: true, createdAt: true, post: { select: { id: true, category: true, displayName: true, where: true, story: true, actionTaken: true, createdAt: true } } } }),
      prisma.postBookmark.findMany({ where: { userId, post: { OR: [{ status: 'VISIBLE' }, { userId, status: { in: ['LIMITED', 'REMOVED'] } }] } }, orderBy: { createdAt: 'desc' }, take: 50, select: { id: true, createdAt: true, post: { select: { id: true, category: true, displayName: true, where: true, story: true, actionTaken: true, createdAt: true } } } }),
      prisma.topicFollow.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, select: { category: true, createdAt: true } }),
      prisma.post.count({ where: { userId } }),
      prisma.action.count({ where: { userId } }),
      prisma.postBookmark.count({ where: { userId } }),
    ])
    if (!user) return authError('Sign in required.', 401)
    return NextResponse.json({ user, profile, actions, posts, shares, bookmarks, topicFollows, summary: { posts: postCount, actions: actionCount, bookmarks: bookmarkCount } }, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch (error) {
    console.error('[user/profile] Profile request failed', error)
    return authError('Unable to load your profile.', 503)
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await auth()
    const userId = session?.user?.id
    if (!userId) return authError('Sign in required.', 401)
    if (!sameOrigin(request)) return authError('Request could not be verified.', 403)
    const parsed = updateProfileSchema.safeParse(await readJsonBody(request))
    if (!parsed.success) return authError('Check your profile details.')
    const bio = parsed.data.bio?.normalize('NFKC').replace(/[\u0000-\u001F\u007F]/g, '').replace(/<[^>]*>/g, '')
    if (bio && !filterContent(bio).clean) {
      return authError('Remove phone numbers, email addresses, payment IDs, and links from your public bio.')
    }
    const profile = await prisma.userProfile.upsert({
      where: { userId },
      create: { userId, ...parsed.data, bio },
      update: { ...parsed.data, bio },
      select: { preferredLanguage: true, state: true, ageBand: true, userType: true, bio: true },
    })
    await auditLog({ actorId: userId, action: 'USER_PROFILE_UPDATED', resource: 'profile' })
    return NextResponse.json({ profile }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('[user/profile] Profile update failed', error)
    return authError('Unable to update your profile right now.', 503)
  }
}
