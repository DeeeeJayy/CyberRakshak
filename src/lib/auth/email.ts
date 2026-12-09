import 'server-only'
import { env } from '@/lib/security/env'
import { auditLog } from '@/lib/security/audit'

type AuthEmail = { to: string; subject: string; url: string }
type ContactAlert = { name: string; email: string; phone?: string | null; topic: string; message: string }

export async function sendContactAlert(request: ContactAlert): Promise<void> {
  if (!env.SUPPORT_EMAIL || !env.RESEND_API_KEY || !env.EMAIL_FROM) return
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: [env.SUPPORT_EMAIL],
        reply_to: request.email,
        subject: `New CyberRakshak help request: ${request.topic}`,
        text: `A new contact request was saved in the admin help queue.\n\nName: ${request.name}\nEmail: ${request.email}\nPhone: ${request.phone || 'Not provided'}\nTopic: ${request.topic}\n\n${request.message}`,
      }),
      signal: AbortSignal.timeout(10_000),
    })
    if (!response.ok) throw new Error(`Resend status ${response.status}`)
  } catch (error) {
    console.error('[contact/email] Support alert delivery failed', error instanceof Error ? error.message : 'unknown error')
    await auditLog({ action: 'CONTACT_ALERT_EMAIL_FAILED', resource: 'contact_request', metadata: { provider: 'resend' } })
  }
}

export function isLocalEmailPreviewEnabled(): boolean {
  if (process.env.CYBERRAKSHAK_LOCAL_EMAIL_MODE !== 'mock') return false
  const authUrl = env.AUTH_URL ?? env.NEXTAUTH_URL
  if (!authUrl) return false

  try {
    return ['localhost', '127.0.0.1', '[::1]'].includes(new URL(authUrl).hostname)
  } catch {
    return false
  }
}

/** Send through Resend when configured; otherwise provide a development-only log sink. */
export async function sendAuthEmail({ to, subject, url }: AuthEmail): Promise<'sent' | 'mock'> {
  if (env.RESEND_API_KEY && env.EMAIL_FROM) {
    let response: Response
    try {
      response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: [to],
        subject,
        text: `${subject}\n\nContinue securely: ${url}\n\nIf you did not request this message, you can ignore it.`,
      }),
      signal: AbortSignal.timeout(10_000),
      })
    } catch {
      console.error('[auth/email] Delivery request failed before a provider response.')
      await auditLog({ action: 'EMAIL_DELIVERY_FAILED', resource: 'email_delivery', metadata: { reason: 'provider_unreachable' } })
      throw new Error('Authentication email could not be delivered.')
    }
    if (!response.ok) {
      console.error('[auth/email] Resend rejected delivery', { status: response.status })
      await auditLog({ action: 'EMAIL_DELIVERY_FAILED', resource: 'email_delivery', metadata: { provider: 'resend', status: response.status } })
      throw new Error('Authentication email could not be delivered.')
    }
    return 'sent'
  }

  if (process.env.NODE_ENV === 'production' && !isLocalEmailPreviewEnabled()) {
    await auditLog({ action: 'EMAIL_DELIVERY_UNAVAILABLE', resource: 'email_delivery', metadata: { reason: 'provider_not_configured' } })
    throw new Error('Email delivery is not configured. Authentication email was not sent.')
  }
  console.info(`[CyberRakshak] mock email, not delivered: ${subject} to ${to}\n${url}`)
  return 'mock'
}
