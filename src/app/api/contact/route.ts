import { NextRequest, NextResponse } from 'next/server'
import { getClientIp } from '@/lib/auth/ip'
import { auth } from '@/auth'
import { prisma } from '@/lib/db/prisma'
import { authError, sameOrigin, readJsonBody } from '@/lib/auth/http'
import { contactRequestSchema } from '@/lib/validation/schemas/contact'
import { checkNamedRateLimit } from '@/lib/rate-limit'
import { hashIdentifier } from '@/lib/auth/tokens'
import { filterContent } from '@/lib/content-filter'
import { auditLog } from '@/lib/security/audit'
import { sendContactAlert } from '@/lib/auth/email'

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return authError('Request could not be verified.', 403)
  const parsed = contactRequestSchema.safeParse(await readJsonBody(request, 16_384))
  if (!parsed.success) return authError('Please check the contact form fields.')
  const content = parsed.data
  const message = content.message.normalize('NFKC').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replace(/<[^>]*>/g, '').trim()
  if (!filterContent(`${content.name} ${content.topic} ${message}`).clean) return authError('Please remove links or payment and identity details. Contact the official 1930 helpline for urgent financial cyber fraud.')
  const ip = getClientIp(request)
  const limit = await checkNamedRateLimit('api', `contact:${hashIdentifier(ip)}`)
  if (!limit.allowed) return authError('Too many requests. Please try again later.', 429)
  const session = await auth()
  try {
    const item = await prisma.contactRequest.create({
      data: { ...content, message, phone: content.phone || null, userId: session?.user?.id ?? null },
      select: { id: true, createdAt: true },
    })
    await auditLog({ actorId: session?.user?.id, targetId: item.id, action: 'CONTACT_REQUEST_CREATED', resource: 'contact_request', ipHash: ip })
    try {
      await sendContactAlert(content)
    } catch (alertError) {
      // The request is already persisted; an alert outage must not tell the
      // visitor it failed and encourage duplicate submissions.
      console.error('[contact] Request saved, but the operator alert failed.', alertError)
    }
    return NextResponse.json({ request: item }, { status: 201, headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('[contact] Request could not be stored', error)
    return authError('Unable to send your request right now. Please try again.', 503)
  }
}
