import { auth } from '@/auth'
import { prisma } from '@/lib/db/prisma'
import { authError } from '@/lib/auth/http'
import { auditLog } from '@/lib/security/audit'
import { connection } from 'next/server'

export async function GET() {
  await connection()
  try {
    const session = await auth()
    const userId = session?.user?.id
    if (!userId) return authError('Sign in required.', 401)
    const [user, profile, posts, contactRequests, actions, reactions, activities, auditEntries] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId }, select: { id: true, email: true, username: true, emailVerified: true, privacyConsentAt: true, privacyNoticeVersion: true, createdAt: true, protectionScore: true, actionCount: true, awarenessLevel: true, streak: true, badges: true, title: true, trustScore: true } }),
      prisma.userProfile.findUnique({ where: { userId } }),
      prisma.post.findMany({ where: { userId }, select: { displayName: true, where: true, category: true, story: true, actionTaken: true, imageId: true, imageAlt: true, status: true, language: true, createdAt: true } }),
      prisma.contactRequest.findMany({ where: { userId }, select: { name: true, email: true, phone: true, topic: true, message: true, status: true, createdAt: true, updatedAt: true } }),
      prisma.action.findMany({ where: { userId }, select: { type: true, metadata: true, createdAt: true } }),
      prisma.reaction.findMany({ where: { userId }, select: { type: true, createdAt: true, post: { select: { category: true, createdAt: true } } } }),
      prisma.userActivity.findMany({ where: { userId }, select: { type: true, metadata: true, createdAt: true } }),
      prisma.auditLog.findMany({ where: { OR: [{ actorId: userId }, { targetId: userId }] }, select: { action: true, resource: true, metadata: true, createdAt: true } }),
    ])
    if (!user) return authError('Account not found.', 404)
    await auditLog({ actorId: userId, action: 'USER_DATA_EXPORTED', resource: 'user' })
    return Response.json({ exportedAt: new Date().toISOString(), user, profile, posts, contactRequests, actions, reactions, activities, auditEntries }, {
      headers: { 'Cache-Control': 'private, no-store', 'Content-Disposition': 'attachment; filename="cyberrakshak-data-export.json"' },
    })
  } catch (error) {
    console.error('[user/export] Data export failed', error)
    return authError('Unable to export your data right now.', 503)
  }
}
