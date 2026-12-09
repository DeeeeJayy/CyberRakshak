import { NextRequest, NextResponse } from 'next/server'
import { getClientIp } from '@/lib/auth/ip'
import argon2 from 'argon2'
import { prisma } from '@/lib/db/prisma'
import { resetPasswordSchema } from '@/lib/validation/schemas/auth'
import { checkNamedRateLimit } from '@/lib/rate-limit'
import { hashToken } from '@/lib/auth/tokens'
import { hashIdentifier } from '@/lib/auth/tokens'
import { authError, sameOrigin, readJsonBody } from '@/lib/auth/http'
import { auditLog } from '@/lib/security/audit'

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return authError('Request could not be verified.', 403)
  const body = await readJsonBody(request)
  const parsed = resetPasswordSchema.safeParse(body)
  if (!parsed.success) return authError(parsed.error.issues[0]?.message ?? 'Check your password.')
  const ip = getClientIp(request)
  if (!(await checkNamedRateLimit('passwordResetIp', `reset:ip:${hashIdentifier(ip)}`)).allowed) return authError('Too many attempts. Try again later.', 429)
  const record = await prisma.verificationToken.findFirst({
    where: { tokenHash: hashToken(parsed.data.token), type: 'PASSWORD_RESET', used: false, expires: { gt: new Date() } },
  })
  if (!record) return authError('This reset link is invalid or expired.', 410)
  const passwordHash = await argon2.hash(parsed.data.password, { type: argon2.argon2id })
  const changed = await prisma.$transaction(async (tx) => {
    const used = await tx.verificationToken.updateMany({ where: { id: record.id, used: false }, data: { used: true } })
    if (used.count !== 1) return false
    await tx.user.update({ where: { id: record.identifier }, data: { passwordHash } })
    await tx.session.deleteMany({ where: { userId: record.identifier } })
    return true
  })
  if (!changed) return authError('This reset link is invalid or expired.', 410)
  await auditLog({ targetId: record.identifier, action: 'PASSWORD_RESET', resource: 'user', ipHash: ip })
  return NextResponse.json({ message: 'Password updated. Please sign in.' }, { headers: { 'Cache-Control': 'no-store' } })
}
