import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes, createHash } from 'node:crypto'
import argon2 from 'argon2'
import { PrismaClient } from '@prisma/client'

const baseUrl = process.env.CYBERRAKSHAK_TEST_BASE_URL?.replace(/\/$/, '')
const databaseUrl = process.env.DATABASE_URL
const safeTestDatabase = process.env.CYBERRAKSHAK_TEST_DATABASE === 'true'
const prisma = new PrismaClient()

function appendCookies(jar: Map<string, string>, response: Response) {
  const cookies = response.headers.getSetCookie?.() ?? [response.headers.get('set-cookie') ?? '']
  for (const cookie of cookies) {
    const pair = cookie.split(';', 1)[0]
    const separator = pair.indexOf('=')
    if (separator > 0) jar.set(pair.slice(0, separator), pair.slice(separator + 1))
  }
}

function cookieHeader(jar: Map<string, string>) {
  return [...jar].map(([key, value]) => `${key}=${value}`).join('; ')
}

async function signIn(email: string, password: string) {
  const jar = new Map<string, string>()
  const csrfResponse = await fetch(`${baseUrl}/api/auth/csrf`)
  assert.equal(csrfResponse.ok, true, 'Auth.js CSRF endpoint should respond')
  appendCookies(jar, csrfResponse)
  const { csrfToken } = await csrfResponse.json() as { csrfToken: string }
  const response = await fetch(`${baseUrl}/api/auth/callback/credentials`, {
    method: 'POST', redirect: 'manual',
    headers: { cookie: cookieHeader(jar), 'content-type': 'application/x-www-form-urlencoded', origin: baseUrl! },
    body: new URLSearchParams({ csrfToken, callbackUrl: `${baseUrl}/en/dashboard`, email, password }),
  })
  appendCookies(jar, response)
  assert.ok(jar.has('authjs.session-token') || jar.has('__Secure-authjs.session-token'), 'Credentials sign-in should set a session cookie')
  return cookieHeader(jar)
}

async function api(path: string, cookie: string, body?: unknown) {
  return fetch(`${baseUrl}${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { cookie, origin: baseUrl!, ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
}

test('HTTP integration: signup, email verification, login, posting, moderation, reactions, report, appeal, account deletion', {
  skip: !baseUrl || !databaseUrl || !safeTestDatabase ? 'Set CYBERRAKSHAK_TEST_BASE_URL, DATABASE_URL, and CYBERRAKSHAK_TEST_DATABASE=true for a disposable integration environment.' : false,
}, async () => {
  assert.ok(baseUrl && databaseUrl)
  const suffix = `${Date.now()}-${randomBytes(4).toString('hex')}`
  const password = 'CyberRakshak-Test-Password-2026!'
  const email = `workflow-${suffix}@example.test`
  const adminEmail = `workflow-admin-${suffix}@example.test`
  const reactorEmail = `workflow-reactor-${suffix}@example.test`
  const createdIds: string[] = []
  let authorId: string | undefined
  let adminId: string | undefined
  let reactorId: string | undefined

  try {
    const registration = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST', headers: { origin: baseUrl, referer: `${baseUrl}/en/register`, 'content-type': 'application/json' },
      body: JSON.stringify({ username: `workflow_${suffix}`.slice(0, 30), email, password, confirmPassword: password, consent: true }),
    })
    assert.equal(registration.status, 201, 'Registration should create an account')
    const author = await prisma.user.findUniqueOrThrow({ where: { email }, select: { id: true } })
    authorId = author.id
    createdIds.push(author.id)

    // Exercise the real verification endpoint with a test-created raw token;
    // the application stores only its SHA-256 hash, as it should.
    const verificationToken = randomBytes(32).toString('base64url')
    const tokenHash = createHash('sha256').update(verificationToken).digest('hex')
    await prisma.verificationToken.create({ data: {
      identifier: author.id, type: 'EMAIL_VERIFICATION', tokenHash, token: tokenHash,
      expires: new Date(Date.now() + 60_000),
    } })
    const verification = await api('/api/auth/verify-email', '', { token: verificationToken })
    assert.equal(verification.status, 200, 'Valid verification token should verify the account')

    const passwordHash = await argon2.hash(password, { type: argon2.argon2id })
    const [admin, reactor] = await Promise.all([
      prisma.user.create({ data: { email: adminEmail, username: `admin_${suffix}`.slice(0, 30), passwordHash, emailVerified: new Date(), role: 'ADMIN' }, select: { id: true } }),
      prisma.user.create({ data: { email: reactorEmail, username: `reactor_${suffix}`.slice(0, 30), passwordHash, emailVerified: new Date() }, select: { id: true } }),
    ])
    adminId = admin.id
    reactorId = reactor.id
    createdIds.push(admin.id, reactor.id)

    const authorCookie = await signIn(email, password)
    const adminCookie = await signIn(adminEmail, password)
    const reactorCookie = await signIn(reactorEmail, password)

    const createPost = (extra: string) => api('/api/community/posts', authorCookie, {
      displayName: 'Workflow tester', where: 'Online marketplace', category: 'OTHER', language: 'en',
      story: `This is an integration story describing a suspicious request and the steps taken to verify it safely. ${extra}`,
      actionTaken: 'I paused, checked through an official channel, and warned someone I trust.',
    })
    const firstPostResponse = await createPost('First case.')
    assert.equal(firstPostResponse.status, 201, 'Signed-in user should be able to submit a story')
    const firstPost = (await firstPostResponse.json() as { post: { id: string } }).post

    const approved = await api('/api/admin/posts', adminCookie, { postId: firstPost.id, status: 'VISIBLE', moderatorNote: 'Reviewed and approved for the community feed.' })
    assert.equal(approved.status, 200, 'Moderator should approve a submitted story')

    const reaction = await api('/api/community/reactions', reactorCookie, { postId: firstPost.id, type: 'SUPPORT' })
    assert.equal(reaction.status, 200, 'Another user should be able to react to a visible story')
    const reactionState = await reaction.json() as { reactions: { SUPPORT: number }; selected: boolean }
    assert.equal(reactionState.selected, true, 'Adding a reaction should report it selected')
    assert.ok(reactionState.reactions.SUPPORT >= 1, 'Adding a reaction should update the count')

    const removedReaction = await fetch(`${baseUrl}/api/community/reactions`, {
      method: 'DELETE', headers: { cookie: reactorCookie, origin: baseUrl!, 'content-type': 'application/json' },
      body: JSON.stringify({ postId: firstPost.id, type: 'SUPPORT' }),
    })
    assert.equal(removedReaction.status, 200, 'Users should be able to remove their reaction')
    const removedReactionState = await removedReaction.json() as { reactions: { SUPPORT: number }; selected: boolean }
    assert.equal(removedReactionState.selected, false, 'Removing a reaction should report it unselected')

    const shared = await api('/api/community/shares', reactorCookie, { postId: firstPost.id })
    assert.equal(shared.status, 200, 'Another user should be able to reshare a visible story')
    assert.equal((await shared.json() as { shared: boolean }).shared, true)
    const unshared = await fetch(`${baseUrl}/api/community/shares`, {
      method: 'DELETE', headers: { cookie: reactorCookie, origin: baseUrl!, 'content-type': 'application/json' },
      body: JSON.stringify({ postId: firstPost.id }),
    })
    assert.equal(unshared.status, 200, 'Users should be able to remove a reshare')
    assert.equal((await unshared.json() as { shared: boolean }).shared, false)

    const bookmark = await api('/api/community/bookmarks', reactorCookie, { postId: firstPost.id })
    assert.equal(bookmark.status, 200, 'Users should be able to save a visible story')
    assert.equal((await bookmark.json() as { saved: boolean }).saved, true)
    const followed = await api('/api/community/topics', reactorCookie, { category: 'OTHER' })
    assert.equal(followed.status, 200, 'Users should be able to follow a community topic')
    const feedWithTopic = await api('/api/community/posts?category=OTHER', reactorCookie)
    assert.equal(feedWithTopic.status, 200)
    const filteredFeed = await feedWithTopic.json() as { posts: { id: string }[]; followedTopics: string[] }
    assert.ok(filteredFeed.followedTopics.includes('OTHER'))
    assert.ok(filteredFeed.posts.some((item) => item.id === firstPost.id), 'Topic filters should return matching visible stories')
    const searchedFeed = await api('/api/community/posts?q=suspicious%20request&sort=oldest', reactorCookie)
    assert.equal(searchedFeed.status, 200, 'Search and date ordering filters should be accepted')
    const communityProfile = await api('/api/user/profile', reactorCookie)
    assert.equal(communityProfile.status, 200)
    const profileData = await communityProfile.json() as { bookmarks: { post: { id: string } }[]; topicFollows: { category: string }[] }
    assert.ok(profileData.bookmarks.some((item) => item.post.id === firstPost.id), 'Saved stories should appear on the user profile')
    assert.ok(profileData.topicFollows.some((item) => item.category === 'OTHER'), 'Followed topics should appear on the user profile')
    const unfollowed = await fetch(`${baseUrl}/api/community/topics`, { method: 'DELETE', headers: { cookie: reactorCookie, origin: baseUrl!, 'content-type': 'application/json' }, body: JSON.stringify({ category: 'OTHER' }) })
    assert.equal(unfollowed.status, 200)
    const unbookmarked = await fetch(`${baseUrl}/api/community/bookmarks`, { method: 'DELETE', headers: { cookie: reactorCookie, origin: baseUrl!, 'content-type': 'application/json' }, body: JSON.stringify({ postId: firstPost.id }) })
    assert.equal(unbookmarked.status, 200)

    const report = await api('/api/community/cases', reactorCookie, { postId: firstPost.id, type: 'REPORT', reason: 'MISLEADING', details: 'Please review the context in this story.' })
    assert.equal(report.status, 201, 'Users should be able to report a visible story')
    const reportCase = (await report.json() as { case: { id: string } }).case
    const closedReport = await api('/api/admin/cases', adminCookie, { caseId: reportCase.id, status: 'DISMISSED', decisionNote: 'Reviewed the context; no policy action is needed.' })
    assert.equal(closedReport.status, 200, 'Moderator should close a report with an explanation')

    const secondPostResponse = await createPost('Second case for appeal.')
    assert.equal(secondPostResponse.status, 201)
    const secondPost = (await secondPostResponse.json() as { post: { id: string } }).post
    const limited = await api('/api/admin/posts', adminCookie, { postId: secondPost.id, status: 'LIMITED', moderatorNote: 'Please add context and avoid identifying details.' })
    assert.equal(limited.status, 200)
    const appeal = await api('/api/community/cases', authorCookie, { postId: secondPost.id, type: 'APPEAL', reason: 'MISSING_CONTEXT', details: 'I can clarify the context without adding personal information.' })
    assert.equal(appeal.status, 201, 'Author should be able to appeal a limited story')
    const appealCase = (await appeal.json() as { case: { id: string } }).case
    const decidedAppeal = await api('/api/admin/cases', adminCookie, { caseId: appealCase.id, status: 'ACTIONED', decisionNote: 'The added context resolves the concern; story restored.' })
    assert.equal(decidedAppeal.status, 200, 'Moderator should resolve an appeal with an explanation')

    const deletion = await fetch(`${baseUrl}/api/user/account`, { method: 'DELETE', headers: { cookie: authorCookie, origin: baseUrl!, 'content-type': 'application/json' }, body: JSON.stringify({ password }) })
    assert.equal(deletion.status, 200, 'User should be able to delete their account after reauthentication')
    const deleted = await prisma.user.findUniqueOrThrow({ where: { id: author.id }, select: { status: true, deletedAt: true } })
    assert.equal(deleted.status, 'DELETED')
    assert.ok(deleted.deletedAt)
  } finally {
    if (createdIds.length) await prisma.user.deleteMany({ where: { id: { in: createdIds } } })
  }
  assert.ok(authorId && adminId && reactorId)
})

after(async () => { await prisma.$disconnect() })
