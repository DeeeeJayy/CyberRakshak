import { createHash, timingSafeEqual } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { getClientIp } from '@/lib/auth/ip'
import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/db/prisma'
import { adminBootstrapSchema } from '@/lib/validation/schemas/admin'
import { checkNamedRateLimit } from '@/lib/rate-limit'
import { hashIdentifier } from '@/lib/auth/tokens'
import { auditLog } from '@/lib/security/audit'
import { env } from '@/lib/security/env'
import { authError, sameOrigin, readJsonBody } from '@/lib/auth/http'

export async function POST(request: NextRequest) {
  try {
    if (!sameOrigin(request)) return authError('Request could not be verified.', 403)
    const ip = getClientIp(request)
    if (!(await checkNamedRateLimit('signup', `admin-bootstrap:${hashIdentifier(ip)}`)).allowed) {
      return authError('Too many attempts. Try again later.', 429)
    }
    const body = await readJsonBody(request)
    const parsed = adminBootstrapSchema.safeParse(body)
    if (!parsed.success || !env.ADMIN_EMAIL || !env.ADMIN_BOOTSTRAP_SECRET) return authError('Bootstrap is unavailable.', 403)

    const secretDigest = (value: string) => createHash('sha256').update(value).digest()
    const validSecret = timingSafeEqual(secretDigest(parsed.data.secret), secretDigest(env.ADMIN_BOOTSTRAP_SECRET))
    if (parsed.data.email !== env.ADMIN_EMAIL.toLowerCase() || !validSecret) return authError('Bootstrap is unavailable.', 403)

    const user = await prisma.user.findUnique({ where: { email: parsed.data.email }, select: { id: true, status: true, emailVerified: true } })
    if (!user || user.status !== 'ACTIVE' || !user.emailVerified) return authError('Verify the configured administrator account before bootstrap.', 409)
    const promoted = await prisma.$transaction(async (tx) => {
      const count = await tx.user.count({ where: { role: 'ADMIN', deletedAt: null } })
      if (count !== 0) return false
      await tx.user.update({ where: { id: user.id }, data: { role: 'ADMIN' } })
      await tx.session.deleteMany({ where: { userId: user.id } })
      return true
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })
    if (!promoted) return authError('Bootstrap has already been used.', 409)
    await auditLog({ actorId: user.id, targetId: user.id, action: 'ADMIN_BOOTSTRAPPED', resource: 'user', ipHash: ip })
    return NextResponse.json({ message: 'Administrator role assigned.' }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('[admin/bootstrap] Bootstrap failed', error)
    return authError('Bootstrap is unavailable.', 503)
  }
}
