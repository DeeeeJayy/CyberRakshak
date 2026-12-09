import { NextRequest, NextResponse } from 'next/server'
import { getClientIp } from '@/lib/auth/ip'
import { prisma } from '@/lib/db/prisma'
import { forgotPasswordSchema } from '@/lib/validation/schemas/auth'
import { checkNamedRateLimit } from '@/lib/rate-limit'
import { createRawToken, hashToken, hashIdentifier } from '@/lib/auth/tokens'
import { isLocalEmailPreviewEnabled, sendAuthEmail } from '@/lib/auth/email'
import { authError, sameOrigin, getRequestLocale, readJsonBody } from '@/lib/auth/http'

const generic = { message: 'If an unverified account exists and email delivery is configured, a link will arrive shortly. Local development does not deliver email; check the server log for the mock link.' }

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return authError('Request could not be verified.', 403)
  const body = await readJsonBody(request)
  const parsed = forgotPasswordSchema.safeParse(body)
  if (!parsed.success) return authError('Enter a valid email address.')

  const ip = getClientIp(request)
  const [emailLimit, ipLimit] = await Promise.all([
    checkNamedRateLimit('passwordReset', `verify:email:${hashIdentifier(parsed.data.email)}`),
    checkNamedRateLimit('passwordResetIp', `verify:ip:${hashIdentifier(ip)}`),
  ])
  if (!emailLimit.allowed || !ipLimit.allowed) return NextResponse.json(generic, { headers: { 'Cache-Control': 'no-store' } })

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email }, select: { id: true, email: true, emailVerified: true, status: true } })
  if (user && !user.emailVerified && user.status === 'ACTIVE') {
    const token = createRawToken()
    await prisma.$transaction([
      prisma.verificationToken.updateMany({ where: { identifier: user.id, type: 'EMAIL_VERIFICATION', used: false }, data: { used: true } }),
      prisma.verificationToken.create({
        data: {
          identifier: user.id,
          type: 'EMAIL_VERIFICATION',
          tokenHash: hashToken(token),
          token: hashToken(token),
          expires: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
      }),
    ])
    const url = new URL(`/${getRequestLocale(request)}/verify-email`, process.env.NEXT_PUBLIC_APP_URL ?? request.nextUrl.origin)
    url.searchParams.set('token', token)
    try {
      const delivery = await sendAuthEmail({ to: user.email, subject: 'Verify your CyberRakshak account', url: url.toString() })
      if (delivery === 'mock' && isLocalEmailPreviewEnabled() && ['localhost', '127.0.0.1', '::1'].includes(request.nextUrl.hostname)) {
        return NextResponse.json({ ...generic, verificationUrl: url.toString() }, { headers: { 'Cache-Control': 'no-store' } })
      }
    } catch (error) {
      console.error('[auth/resend-verification] Email delivery unavailable', error)
    }
  }
  return NextResponse.json(generic, { headers: { 'Cache-Control': 'no-store' } })
}
