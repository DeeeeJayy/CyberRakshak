import { NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/db/prisma'
import { authError } from '@/lib/auth/http'
import { connection } from 'next/server'

export async function GET() {
  await connection()
  try {
    const session = await auth()
    if (!session?.user?.id) return authError('Sign in required.', 401)
    if (session.user.role !== 'ADMIN') return authError('Administrator access required.', 403)
    const logs = await prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' }, take: 100,
      select: { id: true, actorId: true, targetId: true, action: true, resource: true, metadata: true, createdAt: true },
    })
    return NextResponse.json({ logs }, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch (error) {
    console.error('[admin/audit-logs] Audit request failed', error)
    return authError('Unable to load the audit log.', 503)
  }
}
