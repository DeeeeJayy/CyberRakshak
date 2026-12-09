import type { Session } from 'next-auth'
import { authError } from '@/lib/auth/http'

/** Allow unverified new users to finish their profile while preventing community writes. */
export function requireVerifiedEmail(session: Session | null) {
  if (!session?.user?.emailVerified) {
    return authError('Verify your email before taking community actions. You can complete your profile first.', 403)
  }
  return null
}
