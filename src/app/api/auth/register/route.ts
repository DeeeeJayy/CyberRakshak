import { NextRequest, NextResponse } from 'next/server'
import { getClientIp } from '@/lib/auth/ip'
import argon2 from 'argon2'
import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/db/prisma'
import { registerSchema } from '@/lib/validation/schemas/auth'
import { checkNamedRateLimit } from '@/lib/rate-limit'
import { auditLog } from '@/lib/security/audit'
import { createRawToken, hashToken, hashIdentifier } from '@/lib/auth/tokens'
import { sendAuthEmail } from '@/lib/auth/email'
import { authError, sameOrigin, getRequestLocale, readJsonBody } from '@/lib/auth/http'

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return authError('Request could not be verified.', 403)
  const ip = getClientIp(request)
  if (!(await checkNamedRateLimit('signup', `signup:${hashIdentifier(ip)}`)).allowed) return authError('Too many attempts. Try again later.', 429)

  const body = await readJsonBody(request)
  const parsed = registerSchema.safeParse(body)
  if (!parsed.success) return authError(parsed.error.issues[0]?.message ?? 'Check your details.')

  const { username, email, password } = parsed.data
  const token = createRawToken()
  try {
    const passwordHash = await argon2.hash(password, { type: argon2.argon2id })
    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          username,
          email,
          passwordHash,
          role: 'USER',
          privacyConsentAt: new Date(),
          privacyNoticeVersion: '2026-11-04',
          profile: { create: {} },
          // Email verification is required before credentials can be used.
        },
        select: { id: true, email: true },
      })
      await tx.verificationToken.create({
        data: {
          identifier: created.id,
          type: 'EMAIL_VERIFICATION',
          tokenHash: hashToken(token),
          token: hashToken(token),
          expires: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
      })
      return created
    })
    const url = new URL(`/${getRequestLocale(request)}/verify-email`, process.env.NEXT_PUBLIC_APP_URL ?? request.nextUrl.origin)
    url.searchParams.set('token', token)
    let delivery: 'sent' | 'mock' | 'unavailable' = 'unavailable'
    try {
      delivery = await sendAuthEmail({ to: user.email, subject: 'Verify your CyberRakshak account', url: url.toString() })
    } catch (deliveryError) {
      // Keep the account and verification token. A transient email outage must
      // not silently erase a user's profile; they can request another link.
      console.error('[auth/register] Verification email delivery failed; account retained.', deliveryError)
    }
    await auditLog({ actorId: user.id, action: 'USER_REGISTERED', resource: 'user', ipHash: ip }).catch((auditError) => {
      console.error('[auth/register] Could not write registration audit event.', auditError)
    })
    return NextResponse.json({ delivery, message: delivery === 'sent'
      ? 'Account created. Check your inbox for the verification link.'
      : delivery === 'mock'
        ? 'Account created. No email was delivered in local development; the mock verification link is in the server log.'
        : 'Your account and profile were created, but the verification email could not be sent. Try resending the verification email shortly.' }, { status: 201 })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      // Same response for duplicate email/username to avoid exposing account existence.
      return NextResponse.json({ delivery: 'accepted', message: 'If these details are eligible, check your email or sign in to your existing account.' }, { status: 201 })
    }
    console.error('[auth/register] Account creation failed', error)
    return authError('Unable to create your account right now.', 503)
  }
}
