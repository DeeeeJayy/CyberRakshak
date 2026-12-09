import argon2 from 'argon2'
import { unlink } from 'node:fs/promises'
import path from 'node:path'
import { z } from 'zod'
import { auth } from '@/auth'
import { prisma } from '@/lib/db/prisma'
import { auditLog } from '@/lib/security/audit'
import { authError, readJsonBody, sameOrigin } from '@/lib/auth/http'

const deleteSchema = z.object({ password: z.string().min(1).max(128).optional() }).strip()

export async function DELETE(request: Request) {
  try {
    const session = await auth()
    const userId = session?.user?.id
    if (!userId) return authError('Sign in required.', 401)
    if (!sameOrigin(request)) return authError('Request could not be verified.', 403)
    const parsed = deleteSchema.safeParse(await readJsonBody(request))
    if (!parsed.success) return authError('Check your account deletion confirmation.')
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { passwordHash: true } })
    if (!user) return authError('Account not found.', 404)
    if (user.passwordHash) {
      if (!parsed.data.password || !(await argon2.verify(user.passwordHash, parsed.data.password).catch(() => false))) {
        return authError('Password could not be verified.', 403)
      }
    } else if (!session.user.authTime || Date.now() - session.user.authTime > 10 * 60 * 1000) {
      return authError('Sign out and sign in again before deleting this passwordless account.', 403)
    }

    const media = await prisma.communityMedia.findMany({ where: { userId }, select: { id: true } })

    await prisma.$transaction(async (tx) => {
      await tx.session.deleteMany({ where: { userId } })
      await tx.verificationToken.deleteMany({ where: { identifier: userId } })
      await tx.reaction.deleteMany({ where: { userId } })
      await tx.post.deleteMany({ where: { userId } })
      await tx.action.deleteMany({ where: { userId } })
      await tx.userActivity.deleteMany({ where: { userId } })
      await tx.communityCase.updateMany({ where: { reporterId: userId }, data: { reporterId: null } })
      await tx.contactRequest.deleteMany({ where: { userId } })
      await tx.communityMedia.deleteMany({ where: { userId } })
      await tx.userProfile.deleteMany({ where: { userId } })
      await tx.account.deleteMany({ where: { userId } })
      await tx.auditLog.updateMany({ where: { OR: [{ actorId: userId }, { targetId: userId }] }, data: { actorId: null, targetId: null } })
      // The dashboard stats use PlatformStats.lastUpdatedAt as their validator.
      // Cascading deletion changes action/post/reaction counts, so advance it in
      // the same transaction or clients can receive a stale 304 response.
      await tx.platformStats.upsert({ where: { id: 1 }, create: { id: 1 }, update: { lastUpdatedAt: new Date() } })
      await tx.user.update({ where: { id: userId }, data: {
        email: `deleted_${userId}@deleted.invalid`, username: `deleted_${userId}`,
        emailVerified: null, passwordHash: null, role: 'USER', status: 'DELETED', deletedAt: new Date(),
      } })
    })
    await Promise.allSettled(media.map(({ id }) => unlink(path.join(process.cwd(), 'uploads', 'community', id))))
    // Keep deletion auditable without reintroducing a user identifier after
    // the account's prior audit references have been anonymized.
    await auditLog({ action: 'USER_ACCOUNT_DELETED', resource: 'user' })
    return Response.json({ message: 'Your account and personal content have been deleted.' }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('[user/account] Account deletion failed', error)
    return authError('Unable to delete your account right now.', 503)
  }
}
