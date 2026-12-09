import { NextRequest, NextResponse } from 'next/server'
import { getClientIp } from '@/lib/auth/ip'
import { auth } from '@/auth'
import { prisma } from '@/lib/db/prisma'
import { authError, sameOrigin, readJsonBody } from '@/lib/auth/http'
import { contactRequestUpdateSchema } from '@/lib/validation/schemas/contact'
import { auditLog } from '@/lib/security/audit'

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return authError('Sign in required.', 401)
  if (!['ADMIN', 'MODERATOR'].includes(session.user.role)) return authError('You do not have access to contact requests.', 403)
  try {
    const requests = await prisma.contactRequest.findMany({ where: { status: 'OPEN' }, orderBy: { createdAt: 'asc' }, take: 100 })
    return NextResponse.json({ requests }, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch (error) {
    console.error('[admin/contact] Queue load failed', error)
    return authError('Unable to load contact requests.', 503)
  }
}

export async function PATCH(request: NextRequest) {
  const session = await auth()
  const actorId = session?.user?.id
  if (!actorId) return authError('Sign in required.', 401)
  if (!['ADMIN', 'MODERATOR'].includes(session.user.role)) return authError('You do not have access to contact requests.', 403)
  if (!sameOrigin(request)) return authError('Request could not be verified.', 403)
  const parsed = contactRequestUpdateSchema.safeParse(await readJsonBody(request))
  if (!parsed.success) return authError('Choose a contact request and a valid status.')
  try {
    const result = await prisma.contactRequest.updateMany({ where: { id: parsed.data.requestId, status: 'OPEN' }, data: { status: parsed.data.status } })
    if (!result.count) return authError('This contact request was already handled.', 409)
    await auditLog({ actorId, targetId: parsed.data.requestId, action: 'CONTACT_REQUEST_UPDATED', resource: 'contact_request', metadata: { status: parsed.data.status }, ipHash: getClientIp(request) })
    return NextResponse.json({ requestId: parsed.data.requestId, status: parsed.data.status }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('[admin/contact] Update failed', error)
    return authError('Unable to update this request right now.', 503)
  }
}
