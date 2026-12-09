import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/db/prisma'
import { updateAccountStatusSchema } from '@/lib/validation/schemas/admin'
import { auditLog } from '@/lib/security/audit'
import { authError, sameOrigin, readJsonBody } from '@/lib/auth/http'

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ userId: string }> }) {
  try {
    const session = await auth()
    const actorId = session?.user?.id
    if (!actorId) return authError('Sign in required.', 401)
    if (session.user.role !== 'ADMIN') return authError('Administrator access required.', 403)
    if (!sameOrigin(request)) return authError('Request could not be verified.', 403)
    const { userId } = await params
    if (userId === actorId) return authError('You cannot change your own account status.', 403)
    const parsed = updateAccountStatusSchema.safeParse(await readJsonBody(request))
    if (!parsed.success) return authError('Choose a valid account status.')

    const result = await prisma.$transaction(async (tx) => {
      const target = await tx.user.findFirst({ where: { id: userId, deletedAt: null }, select: { id: true, role: true, status: true } })
      if (!target) return { kind: 'missing' as const }
      if (target.role === 'ADMIN' && target.status === 'ACTIVE' && parsed.data.status !== 'ACTIVE') {
        const activeAdmins = await tx.user.count({ where: { role: 'ADMIN', status: 'ACTIVE', deletedAt: null } })
        if (activeAdmins <= 1) return { kind: 'last-admin' as const }
      }
      const updated = await tx.user.update({ where: { id: userId }, data: { status: parsed.data.status }, select: { id: true, status: true } })
      await tx.session.deleteMany({ where: { userId } })
      return { kind: 'updated' as const, previousStatus: target.status, user: updated }
    }, { isolationLevel: 'Serializable' })
    if (result.kind === 'missing') return authError('User not found.', 404)
    if (result.kind === 'last-admin') return authError('At least one active administrator must remain.', 409)
    await auditLog({ actorId, targetId: result.user.id, action: 'USER_STATUS_CHANGED', resource: 'user', metadata: { from: result.previousStatus, to: result.user.status } })
    return NextResponse.json({ user: result.user }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('[admin/users] Account status update failed', error)
    return authError('Unable to update this account right now.', 503)
  }
}
