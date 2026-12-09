import 'server-only'
import { createHash, randomBytes } from 'node:crypto'

export function createRawToken(): string {
  return randomBytes(32).toString('base64url')
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

export function hashIdentifier(value: string): string {
  return createHash('sha256').update(value).digest('hex')
}
