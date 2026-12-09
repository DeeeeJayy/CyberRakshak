/**
 * CyberRakshak Request Proxy
 *
 * Handles:
 * 1. Locale-based routing — redirects /path to /en/path (or detected locale)
 * 2. Route protection — redirects unauthenticated users away from protected routes
 * 3. Security headers — attached to every response
 *
 * NOTE: In Next.js 16, the file is named `proxy.ts` and exports `proxy`.
 * The old `middleware.ts` / `middleware` convention is deprecated.
 */

import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { SUPPORTED_LOCALES, DEFAULT_LOCALE, type Locale } from './i18n'
import { getSecurityHeaders } from './lib/security/headers'

// ─────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────

function getLocaleFromPathname(pathname: string): Locale | null {
  const segment = pathname.split('/')[1]
  if (SUPPORTED_LOCALES.includes(segment as Locale)) {
    return segment as Locale
  }
  return null
}

function getPreferredLocale(request: NextRequest): Locale {
  const saved = request.cookies.get('cyberrakshak-locale')?.value
  if (SUPPORTED_LOCALES.includes(saved as Locale)) return saved as Locale
  const acceptLanguage = request.headers.get('accept-language') ?? ''
  for (const locale of SUPPORTED_LOCALES) {
    if (acceptLanguage.toLowerCase().startsWith(locale)) return locale
    if (locale === 'hi' && acceptLanguage.toLowerCase().includes('hi')) return 'hi'
  }
  return DEFAULT_LOCALE
}

// Protected route prefixes (after the locale segment)
const PROTECTED_PREFIXES = ['/(dashboard)', '/dashboard', '/profile', '/settings', '/community', '/admin']

function isProtectedPath(localelessPath: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) =>
      localelessPath === prefix ||
      localelessPath.startsWith(prefix + '/')
  )
}

// ─────────────────────────────────────────────
// Proxy function
// ─────────────────────────────────────────────

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // API routes (including Auth.js) are not locale-prefixed.
  if (pathname.startsWith('/api/')) {
    const response = NextResponse.next()
    const securityHeaders = getSecurityHeaders({ production: process.env.NODE_ENV === 'production' })
    for (const [name, value] of Object.entries(securityHeaders)) response.headers.set(name, value)
    return response
  }

  // 1. Locale injection — if pathname has no locale prefix, redirect
  const existingLocale = getLocaleFromPathname(pathname)
  if (!existingLocale) {
    const locale = getPreferredLocale(request)
    request.nextUrl.pathname = `/${locale}${pathname}`
    return NextResponse.redirect(request.nextUrl)
  }

  // 2. Auth guard — check session cookie for protected routes
  const localelessPath = pathname.slice(existingLocale.length + 1) || '/'

  if (isProtectedPath(localelessPath)) {
    // Auth.js v5 session cookie name
    const sessionToken =
      request.cookies.get('authjs.session-token')?.value ??
      request.cookies.get('__Secure-authjs.session-token')?.value

    if (!sessionToken) {
      const loginUrl = new URL(`/${existingLocale}/login`, request.url)
      loginUrl.searchParams.set('callbackUrl', pathname)
      return NextResponse.redirect(loginUrl)
    }
  }

  // 3. Attach a fresh CSP nonce to page requests so Next.js can safely hydrate
  // inline RSC/bootstrap scripts. The request header lets Next.js apply it.
  const isProduction = process.env.NODE_ENV === 'production'
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64')
  const securityHeaders = getSecurityHeaders({ production: isProduction, nonce })
  const requestHeaders = new Headers(request.headers)
  requestHeaders.set('x-nonce', nonce)
  requestHeaders.set('Content-Security-Policy', securityHeaders['Content-Security-Policy'])
  const response = NextResponse.next({ request: { headers: requestHeaders } })
  for (const [name, value] of Object.entries(securityHeaders)) {
    response.headers.set(name, value)
  }

  return response
}

export const config = {
  matcher: [
    /*
     * Match all paths except:
     * - _next/static (static assets)
     * - _next/image (image optimization)
     * - favicon.ico, sitemap.xml, robots.txt, PWA shell files
     * - public folder files
     */
    '/((?!_next/static|_next/image|favicon\\.ico|sitemap\\.xml|robots\\.txt|manifest\\.webmanifest|offline\\.html|sw\\.js|images/|icons/|models/).*)',
  ],
}
