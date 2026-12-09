import { PrismaClient } from '@prisma/client'
import { unlink } from 'node:fs/promises'
import path from 'node:path'

const prisma = new PrismaClient()

async function runRetention() {
  const now = new Date()
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
  const ninetyDaysAgo = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000)
  const oneYearAgo = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000)
  const abandonedMediaBefore = new Date(now.getTime() - 24 * 60 * 60 * 1000)
  const abandonedMedia = await prisma.communityMedia.findMany({ where: { post: null, createdAt: { lt: abandonedMediaBefore } }, select: { id: true } })
  const [sessions, tokens, activities, auditLogs, deletedAccounts, contactRequests, auditIpHashes, activityIpHashes] = await prisma.$transaction([
    prisma.session.deleteMany({ where: { expires: { lt: now } } }),
    prisma.verificationToken.deleteMany({ where: { OR: [{ expires: { lt: now } }, { createdAt: { lt: oneYearAgo } }] } }),
    prisma.userActivity.deleteMany({ where: { createdAt: { lt: oneYearAgo } } }),
    prisma.auditLog.deleteMany({ where: { createdAt: { lt: oneYearAgo } } }),
    prisma.user.deleteMany({ where: { status: 'DELETED', deletedAt: { lt: thirtyDaysAgo } } }),
    prisma.contactRequest.deleteMany({ where: { createdAt: { lt: oneYearAgo } } }),
    prisma.auditLog.updateMany({ where: { createdAt: { lt: ninetyDaysAgo }, ipHash: { not: null } }, data: { ipHash: null } }),
    prisma.userActivity.updateMany({ where: { createdAt: { lt: ninetyDaysAgo }, ipHash: { not: null } }, data: { ipHash: null } }),
  ])
  const removedMedia: string[] = []
  for (const { id } of abandonedMedia) {
    const removed = await prisma.communityMedia.deleteMany({ where: { id, post: null } })
    if (removed.count) removedMedia.push(id)
  }
  await Promise.allSettled(removedMedia.map((id) => unlink(path.join(process.cwd(), 'uploads', 'community', id))))
  console.info('[retention] removed expired records', {
    expiredSessions: sessions.count,
    verificationTokens: tokens.count,
    userActivities: activities.count,
    auditLogs: auditLogs.count,
    deletedAccounts: deletedAccounts.count,
    contactRequests: contactRequests.count,
    abandonedImages: removedMedia.length,
    auditIpHashes: auditIpHashes.count,
    activityIpHashes: activityIpHashes.count,
  })
}

runRetention().catch((error) => {
  console.error('[retention] job failed')
  console.error(error instanceof Error ? error.message : 'Unknown error')
  process.exitCode = 1
}).finally(async () => prisma.$disconnect())
