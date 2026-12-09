/**
 * Security headers helper.
 *
 * Used by proxy.ts (Next.js middleware equivalent) to attach
 * security headers to every response.
 *
 * CSP notes:
 * - Development tooling needs 'unsafe-eval'; rendered scripts use a per-request nonce.
 * - Inline styles are currently emitted by the app's rendered styles.
 * - worker-src blob: is kept for the isolated WebGL scene.
 */

export interface SecurityHeadersOptions {
  /** Set to true in production to add HSTS header */
  production?: boolean
  /** Per-request nonce used by Next.js for rendered inline scripts. */
  nonce?: string
}

export function getSecurityHeaders(
  options: SecurityHeadersOptions = {}
): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Security-Policy': buildCsp(options.production === true, options.nonce),
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Cross-Origin-Resource-Policy': 'same-origin',
    'X-Permitted-Cross-Domain-Policies': 'none',
  }

  if (options.production) {
    headers['Strict-Transport-Security'] =
      'max-age=63072000; includeSubDomains'
  }

  return headers
}

function buildCsp(production: boolean, nonce?: string): string {
  const directives: Record<string, string> = {
    'default-src': "'self'",
    // Next.js hydration uses inline scripts; a per-request nonce allows those safely.
    // Next.js emits same-origin chunk tags without a nonce. Keep those chunks
    // loadable via 'self'; the nonce still gates inline bootstrap scripts.
    'script-src': ["'self'", ...(nonce ? [`'nonce-${nonce}'`] : []), ...(!production ? ["'unsafe-eval'"] : [])].join(' '),
    // Inline styles are required by the current Tailwind output.
    'style-src': "'self' 'unsafe-inline'",
    'font-src': "'self'",
    'img-src': "'self' data: blob:",
    'connect-src': "'self'",
    'base-uri': "'self'",
    'form-action': "'self'",
    'object-src': "'none'",
    // blob: needed for three.js workers
    'worker-src': 'blob:',
    'frame-ancestors': "'none'",
  }

  return Object.entries(directives)
    .map(([key, value]) => `${key} ${value}`)
    .join('; ')
}
