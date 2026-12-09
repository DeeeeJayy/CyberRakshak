import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyEmailSchema } from '@/lib/validation/schemas/auth'
import { hashToken } from '@/lib/auth/tokens'
import { authError, sameOrigin, readJsonBody } from '@/lib/auth/http'
import { auditLog } from '@/lib/security/audit'

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return authError('Request could not be verified.', 403)
  const body = await readJsonBody(request)
  const parsed = verifyEmailSchema.safeParse(body)
  if (!parsed.success) return authError('This verification link is invalid or expired.')
  const record = await prisma.verificationToken.findFirst({
    where: { tokenHash: hashToken(parsed.data.token), type: 'EMAIL_VERIFICATION', used: false, expires: { gt: new Date() } },
  })
  if (!record) return authError('This verification link is invalid or expired.', 410)
  const changed = await prisma.$transaction(async (tx) => {
    const result = await tx.verificationToken.updateMany({ where: { id: record.id, used: false }, data: { used: true } })
    if (result.count !== 1) return false
    await tx.user.update({ where: { id: record.identifier }, data: { emailVerified: new Date() } })
    return true
  })
  if (!changed) return authError('This verification link is invalid or expired.', 410)
  await auditLog({ targetId: record.identifier, action: 'EMAIL_VERIFIED', resource: 'user' })
  return NextResponse.json({ message: 'Your email is verified. You can now sign in.' }, { headers: { 'Cache-Control': 'no-store' } })
}
