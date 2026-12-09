import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { contactRequestSchema } from '../src/lib/validation/schemas/contact'
import { getCommunityImageType } from '../src/lib/community/media'

describe('contactRequestSchema', () => {
  it('trims a valid email before storing it', () => {
    const result = contactRequestSchema.safeParse({
      name: 'Aarav Sharma', email: '  aarav@example.com  ', topic: 'Account help', message: 'I need help securing my account after a suspicious login.',
    })
    assert.equal(result.success, true)
    if (result.success) assert.equal(result.data.email, 'aarav@example.com')
  })

  it('rejects an invalid email address', () => {
    const result = contactRequestSchema.safeParse({
      name: 'Aarav Sharma', email: 'not-an-email', topic: 'Account help', message: 'I need help securing my account after a suspicious login.',
    })
    assert.equal(result.success, false)
  })
})

describe('community image validation', () => {
  it('rejects a truncated JPEG with only a matching header', () => {
    assert.equal(getCommunityImageType(new Uint8Array([0xff, 0xd8, 0xff, 0x00])), null)
  })

  it('rejects a truncated PNG header', () => {
    assert.equal(getCommunityImageType(new Uint8Array([0x89, 0x50, 0x4e, 0x47])), null)
  })

  it('rejects a WebP header with an inconsistent declared file length', () => {
    const bytes = new Uint8Array(20)
    bytes.set([0x52, 0x49, 0x46, 0x46], 0)
    bytes.set([0x57, 0x45, 0x42, 0x50], 8)
    assert.equal(getCommunityImageType(bytes), null)
  })
})
