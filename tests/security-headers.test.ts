import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getSecurityHeaders } from '../src/lib/security/headers'

test('production CSP allows Next.js same-origin chunks and keeps inline scripts nonce-gated', () => {
  const csp = getSecurityHeaders({ production: true, nonce: 'request-nonce' })['Content-Security-Policy']
  const scriptPolicy = csp.split(';').find((directive) => directive.trimStart().startsWith('script-src'))

  assert.ok(scriptPolicy)
  assert.match(scriptPolicy, /'self'/)
  assert.match(scriptPolicy, /'nonce-request-nonce'/)
  assert.doesNotMatch(scriptPolicy, /'strict-dynamic'/)
  assert.doesNotMatch(scriptPolicy, /'unsafe-inline'/)
})
