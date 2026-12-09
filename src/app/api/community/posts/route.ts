import { NextRequest, NextResponse } from 'next/server'
import { getClientIp } from '@/lib/auth/ip'
import { Prisma } from '@prisma/client'
import { auth } from '@/auth'
import { prisma } from '@/lib/db/prisma'
import { createPostSchema } from '@/lib/validation/schemas/community'
import { filterFields } from '@/lib/content-filter'
import { checkNamedRateLimit, checkRateLimit } from '@/lib/rate-limit'
import { auditLog } from '@/lib/security/audit'
import { hashIdentifier } from '@/lib/auth/tokens'
import { env } from '@/lib/security/env'
import { authError, sameOrigin, getRequestLocale, readJsonBody } from '@/lib/auth/http'
import { requireVerifiedEmail } from '@/lib/auth/verified'
import { getIndiaDayStart } from '@/lib/utils/format'
import { connection } from 'next/server'
import { ScamCategoryValues } from '@/lib/validation/schemas/community'

const PAGE_SIZE = 10
const CONTACT_INFO_MESSAGE = {
  en: 'Please remove phone numbers, emails, UPI IDs, and links before sharing.',
  hi: 'साझा करने से पहले फ़ोन नंबर, ईमेल, UPI ID और लिंक हटाएँ।',
}

export async function GET(request: NextRequest) {
  await connection()
  try {
    return await readFeed(request)
  } catch (error) {
    console.error('[community/posts] Feed request failed', error)
    return authError('Unable to load community stories right now.', 503)
  }
}

async function readFeed(request: NextRequest) {
  const session = await auth()
  const userId = session?.user?.id
  if (!userId) return authError('Sign in to view community stories.', 401)

  const query = request.nextUrl.searchParams
  const cursor = query.get('cursor')
  const language = query.get('language')
  const category = query.get('category')
  const search = query.get('q')?.trim().slice(0, 80)
  const sort = query.get('sort') ?? 'newest'
  const following = query.get('following') === 'true'
  if (language && language !== 'en' && language !== 'hi') return authError('Choose a supported language filter.')
  if (category && !ScamCategoryValues.includes(category as typeof ScamCategoryValues[number])) return authError('Choose a supported topic filter.')
  if (sort !== 'newest' && sort !== 'oldest') return authError('Choose a supported story order.')
  if (query.get('q') && query.get('q')!.length > 80) return authError('Search text is too long.')
  if (cursor && !/^[a-zA-Z0-9_-]{8,64}$/.test(cursor)) return authError('Invalid feed cursor.')
  const viewer = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } })
  if (!viewer) return authError('Sign in to view community stories.', 401)
  const followedTopicsForFeed = following
    ? await prisma.topicFollow.findMany({ where: { userId }, select: { category: true } })
    : null
  const visibilityWhere: Prisma.PostWhereInput = {
    OR: [{ status: 'VISIBLE' }, { status: 'LIMITED', userId }],
  }
  const where: Prisma.PostWhereInput = {
    AND: [
      visibilityWhere,
      ...(following ? [{ category: { in: followedTopicsForFeed?.map((item) => item.category) ?? [] } }] : []),
      ...(language ? [{ language }] : []),
      ...(category ? [{ category: category as Prisma.EnumScamCategoryFilter['equals'] }] : []),
      ...(search ? [{ OR: [
        { story: { contains: search, mode: 'insensitive' as const } },
        { actionTaken: { contains: search, mode: 'insensitive' as const } },
        { where: { contains: search, mode: 'insensitive' as const } },
        { displayName: { contains: search, mode: 'insensitive' as const } },
      ] }] : []),
    ],
  }

  const posts = await prisma.post.findMany({
    where,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    orderBy: [{ createdAt: sort === 'oldest' ? 'asc' : 'desc' }, { id: sort === 'oldest' ? 'asc' : 'desc' }],
    take: PAGE_SIZE + 1,
    select: {
      id: true, displayName: true, where: true, category: true, story: true, moderatorNote: true,
      actionTaken: true, status: true, createdAt: true, trustScoreSnapshot: true, language: true,
      imageId: true, imageAlt: true, user: { select: { username: true } },
    },
  })
  const hasMore = posts.length > PAGE_SIZE
  const page = posts.slice(0, PAGE_SIZE)
  const ids = page.map((post) => post.id)
  const [groups, viewerReactions, shareGroups, viewerShares, viewerBookmarks, topicFollows] = await Promise.all([
    ids.length ? prisma.reaction.groupBy({ by: ['postId', 'type'], where: { postId: { in: ids } }, _count: { _all: true } }) : Promise.resolve([]),
    ids.length ? prisma.reaction.findMany({ where: { postId: { in: ids }, userId }, select: { postId: true, type: true } }) : Promise.resolve([]),
    ids.length ? prisma.postShare.groupBy({ by: ['postId'], where: { postId: { in: ids } }, _count: { _all: true } }) : Promise.resolve([]),
    ids.length ? prisma.postShare.findMany({ where: { postId: { in: ids }, userId }, select: { postId: true } }) : Promise.resolve([]),
    ids.length ? prisma.postBookmark.findMany({ where: { postId: { in: ids }, userId }, select: { postId: true } }) : Promise.resolve([]),
    followedTopicsForFeed ? Promise.resolve(followedTopicsForFeed) : prisma.topicFollow.findMany({ where: { userId }, select: { category: true } }),
  ])
  const reactionCounts = Object.fromEntries(ids.map((id) => [id, { SHIELD: 0, FIRE: 0, IDEA: 0, SUPPORT: 0 }]))
  for (const group of groups) reactionCounts[group.postId][group.type] = group._count._all
  const reacted = new Map<string, string[]>()
  for (const reaction of viewerReactions) {
    const types = reacted.get(reaction.postId) ?? []
    types.push(reaction.type)
    reacted.set(reaction.postId, types)
  }
  const shareCounts = Object.fromEntries(ids.map((id) => [id, 0]))
  for (const group of shareGroups) shareCounts[group.postId] = group._count._all
  const sharedPostIds = new Set(viewerShares.map((share) => share.postId))
  const bookmarkedPostIds = new Set(viewerBookmarks.map((bookmark) => bookmark.postId))

  return NextResponse.json({
    posts: page.map((post) => ({
      ...post,
      imageUrl: post.imageId ? `/api/community/media/${post.imageId}` : null,
      authorUsername: post.user.username,
      reactions: reactionCounts[post.id],
      viewerReactions: reacted.get(post.id) ?? [],
      shareCount: shareCounts[post.id],
      viewerShared: sharedPostIds.has(post.id),
      viewerSaved: bookmarkedPostIds.has(post.id),
    })),
    nextCursor: hasMore ? page.at(-1)?.id ?? null : null,
    followedTopics: topicFollows.map((item) => item.category),
  }, { headers: { 'Cache-Control': 'private, no-store' } })
}

export async function POST(request: NextRequest) {
  const session = await auth()
  const userId = session?.user?.id
  if (!userId) return authError('Sign in to share a story.', 401)
  const verificationError = requireVerifiedEmail(session)
  if (verificationError) return verificationError
  const locale = getRequestLocale(request)
  if (!sameOrigin(request)) return authError('Request could not be verified.', 403)

  const body = await readJsonBody(request)
  const parsed = createPostSchema.safeParse(body)
  if (!parsed.success) return authError(parsed.error.issues[0]?.message ?? 'Check your story details.')
  const content = parsed.data
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { trustScore: true, username: true } })
  if (!user) return authError('Sign in to share a story.', 401)
  const pii = filterFields({ displayName: content.displayName ?? user.username, where: content.where ?? '', story: content.story, actionTaken: content.actionTaken, imageAlt: content.imageAlt ?? '' })
  if (!pii.clean) return authError(CONTACT_INFO_MESSAGE[locale])

  // Keep plain text safe at rest and let React escape it again when rendering.
  const cleanText = (value: string) => value.normalize('NFKC').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replace(/<[^>]*>/g, '').trim()
  const safe = {
    displayName: cleanText(content.displayName ?? user.username),
    where: cleanText(content.where ?? 'CyberRakshak community'),
    story: cleanText(content.story),
    actionTaken: cleanText(content.actionTaken),
  }
  const sanitizedFilter = filterFields({ ...safe, imageAlt: content.imageAlt ?? '' })
  if (!sanitizedFilter.clean) return authError(CONTACT_INFO_MESSAGE[locale])
  const sanitizedValidation = createPostSchema.safeParse({ ...safe, category: content.category, language: content.language, imageId: content.imageId, imageAlt: content.imageAlt })
  if (!sanitizedValidation.success) return authError('Please revise your story after removing unsafe markup.')
  if (content.imageId) {
    const media = await prisma.communityMedia.findFirst({ where: { id: content.imageId, userId, post: null }, select: { id: true } })
    if (!media) return authError('Choose an image you uploaded for this post.')
  }

  const startOfDay = getIndiaDayStart()
  const nextDayStart = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000)
  const dailyLimit = user.trustScore < 50 ? 1 : env.MAX_POSTS_PER_DAY
  const ip = getClientIp(request)
  const [ipRate, userRate] = await Promise.all([
    checkNamedRateLimit('api', `post:ip:${hashIdentifier(ip)}`),
    checkRateLimit(`post:user:${hashIdentifier(userId)}:${startOfDay.toISOString()}`, {
      limit: dailyLimit,
      windowMs: Math.max(1, nextDayStart.getTime() - Date.now()),
    }),
  ])
  if (!ipRate.allowed || !userRate.allowed) {
    await auditLog({ actorId: userId, action: 'POST_RATE_LIMITED', resource: 'post', ipHash: ip })
    return authError('You have reached the story limit. Try again later.', 429)
  }

  try {
    const post = await prisma.$transaction(async (tx) => {
      const count = await tx.post.count({ where: { userId, createdAt: { gte: startOfDay } } })
      if (count >= dailyLimit) return null
      const created = await tx.post.create({
        data: {
          userId,
          ...safe,
          imageId: content.imageId ?? null,
          imageAlt: content.imageId ? content.imageAlt || null : null,
          category: content.category,
          language: content.language,
          trustScoreSnapshot: user.trustScore,
          status: 'VISIBLE',
        },
        select: { id: true, category: true, story: true, actionTaken: true, imageId: true, imageAlt: true, status: true, createdAt: true },
      })
      await tx.platformStats.upsert({ where: { id: 1 }, create: { id: 1 }, update: { lastUpdatedAt: new Date() } })
      return created
    }, { isolationLevel: 'Serializable' })
    if (!post) return authError('You have reached today’s story limit.', 429)
    await auditLog({ actorId: userId, targetId: post.id, action: 'POST_PUBLISHED', resource: 'post', metadata: { status: post.status }, ipHash: ip })
    return NextResponse.json({ post, message: 'Your story is now visible in the community.' }, { status: 201, headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('[community/posts] Post creation failed', error)
    return authError('Unable to submit your story right now.', 503)
  }
}
