import { isIP } from 'node:net'

/**
 * Resolve the address used by abuse limits and audit records. The deployment
 * edge must overwrite or append X-Forwarded-For; take the rightmost valid
 * address, which is the closest-proxy-added value in a standard proxy chain.
 */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) {
    const candidates = forwarded.slice(0, 2_048).split(',').slice(-16).reverse()
    const address = candidates.map((value) => value.trim()).find((value) => isIP(value) !== 0)
    if (address) return address.toLowerCase()
  }

  const realIp = request.headers.get('x-real-ip')?.trim()
  return realIp && isIP(realIp) !== 0 ? realIp.toLowerCase() : 'unknown'
}
