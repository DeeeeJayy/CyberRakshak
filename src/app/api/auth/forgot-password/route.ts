import { NextRequest, NextResponse } from 'next/server'
import { getClientIp } from '@/lib/auth/ip'
import { prisma } from '@/lib/db/prisma'
import { forgotPasswordSchema } from '@/lib/validation/schemas/auth'
import { checkNamedRateLimit } from '@/lib/rate-limit'
import { createRawToken, hashToken, hashIdentifier } from '@/lib/auth/tokens'
import { sendAuthEmail } from '@/lib/auth/email'
import { authError, sameOrigin, getRequestLocale, readJsonBody } from '@/lib/auth/http'

const generic = { message: 'If an account exists and email delivery is configured, reset instructions will arrive shortly. Local development does not deliver email; check the server log for the mock link.' }

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return authError('Request could not be verified.', 403)
  const body = await readJsonBody(request)
  const parsed = forgotPasswordSchema.safeParse(body)
  if (!parsed.success) return authError('Enter a valid email address.')
  const email = parsed.data.email
  const ip = getClientIp(request)
  const [emailLimit, ipLimit] = await Promise.all([
    checkNamedRateLimit('passwordReset', `reset:${hashIdentifier(email)}`),
    checkNamedRateLimit('passwordResetIp', `reset:ip:${hashIdentifier(ip)}`),
  ])
  if (!emailLimit.allowed || !ipLimit.allowed) {
    return NextResponse.json(generic, { headers: { 'Cache-Control': 'no-store' } })
  }
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true, email: true, status: true } })
  if (user?.status === 'ACTIVE') {
    const token = createRawToken()
    await prisma.verificationToken.create({
      data: {
        identifier: user.id,
        type: 'PASSWORD_RESET',
        tokenHash: hashToken(token),
        token: hashToken(token),
        expires: new Date(Date.now() + 60 * 60 * 1000),
      },
    })
    const url = new URL(`/${getRequestLocale(request)}/reset-password`, process.env.NEXT_PUBLIC_APP_URL ?? request.nextUrl.origin)
    url.searchParams.set('token', token)
    try {
      await sendAuthEmail({ to: user.email, subject: 'Reset your CyberRakshak password', url: url.toString() })
    } catch (error) {
      console.error('[auth/forgot-password] Email delivery unavailable', error)
    }
  }
  return NextResponse.json(generic, { headers: { 'Cache-Control': 'no-store' } })
}
