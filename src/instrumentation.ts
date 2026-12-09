import { getEnv } from '@/lib/security/env'

/** Validate runtime configuration before the server accepts requests. */
export function register() {
  getEnv()
}
