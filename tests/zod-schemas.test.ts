/**
 * Tests for Zod validation schemas.
 *
 * Uses Node.js built-in test runner (node:test).
 * Run with: npx tsx --test tests/zod-schemas.test.ts
 */

import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from '../src/lib/validation/schemas/auth'

import {
  createPostSchema,
  createActionSchema,
  reactionSchema,
} from '../src/lib/validation/schemas/community'

import { updateProfileSchema } from '../src/lib/validation/schemas/user'
import { adminBootstrapSchema, moderatePostSchema, updateAccountStatusSchema, updateRoleSchema } from '../src/lib/validation/schemas/admin'

// ─────────────────────────────────────────────
// Helper
// ─────────────────────────────────────────────

function passes(schema: { safeParse: (v: unknown) => { success: boolean } }, value: unknown): boolean {
  return schema.safeParse(value).success
}

function fails(schema: { safeParse: (v: unknown) => { success: boolean } }, value: unknown): boolean {
  return !schema.safeParse(value).success
}

// ─────────────────────────────────────────────
// registerSchema
// ─────────────────────────────────────────────

describe('registerSchema', () => {
  const valid = {
    username: 'cyber_rakshak',
    email: 'user@example.com',
    password: 'Str0ng!Pass@word',
    confirmPassword: 'Str0ng!Pass@word',
    consent: true,
  }

  it('accepts a valid registration', () => {
    assert.ok(passes(registerSchema, valid))
  })

  it('requires explicit privacy consent', () => {
    assert.ok(fails(registerSchema, { ...valid, consent: false }))
    const withoutConsent = { username: valid.username, email: valid.email, password: valid.password }
    assert.ok(fails(registerSchema, withoutConsent))
  })

  it('rejects username shorter than 3 chars', () => {
    assert.ok(fails(registerSchema, { ...valid, username: 'ab' }))
  })

  it('rejects username longer than 30 chars', () => {
    assert.ok(fails(registerSchema, { ...valid, username: 'a'.repeat(31) }))
  })

  it('rejects username with spaces', () => {
    assert.ok(fails(registerSchema, { ...valid, username: 'cyber rakshak' }))
  })

  it('rejects username with leading hyphen', () => {
    assert.ok(fails(registerSchema, { ...valid, username: '-username' }))
  })

  it('rejects username with trailing underscore', () => {
    assert.ok(fails(registerSchema, { ...valid, username: 'username_' }))
  })

  it('accepts username with middle underscore', () => {
    assert.ok(passes(registerSchema, { ...valid, username: 'cyber_user' }))
  })

  it('accepts username with middle hyphen', () => {
    assert.ok(passes(registerSchema, { ...valid, username: 'cyber-user' }))
  })

  it('rejects invalid email', () => {
    assert.ok(fails(registerSchema, { ...valid, email: 'not-an-email' }))
  })

  it('rejects email longer than 255 chars', () => {
    assert.ok(fails(registerSchema, { ...valid, email: 'a'.repeat(250) + '@b.com' }))
  })

  it('normalizes email to lowercase', () => {
    const result = registerSchema.safeParse({ ...valid, email: 'USER@EXAMPLE.COM' })
    assert.ok(result.success)
    if (result.success) {
      assert.equal(result.data.email, 'user@example.com')
    }
  })

  it('rejects password shorter than 12 chars', () => {
    assert.ok(fails(registerSchema, { ...valid, password: 'Short1!' }))
  })

  it('rejects password longer than 128 chars', () => {
    assert.ok(fails(registerSchema, { ...valid, password: 'Aa1!' + 'x'.repeat(125) }))
  })

  it('rejects password with no uppercase', () => {
    assert.ok(fails(registerSchema, { ...valid, password: 'str0ng!password' }))
  })

  it('rejects password with no lowercase', () => {
    assert.ok(fails(registerSchema, { ...valid, password: 'STR0NG!PASSWORD' }))
  })

  it('rejects password with no digit', () => {
    assert.ok(fails(registerSchema, { ...valid, password: 'Strong!Password' }))
  })

  it('rejects password with no special char', () => {
    assert.ok(fails(registerSchema, { ...valid, password: 'Str0ngPassword1' }))
  })

  it('rejects password with spaces', () => {
    assert.ok(fails(registerSchema, { ...valid, password: 'Str0ng !Pass@word' }))
  })

  it('rejects a mismatched confirmation password', () => {
    assert.ok(fails(registerSchema, { ...valid, confirmPassword: 'Different!Pass123' }))
  })

  it('strips unknown keys', () => {
    const result = registerSchema.safeParse({ ...valid, admin: true })
    assert.ok(result.success)
    if (result.success) {
      assert.ok(!('admin' in result.data))
    }
  })
})

// ─────────────────────────────────────────────
// loginSchema
// ─────────────────────────────────────────────

describe('loginSchema', () => {
  it('accepts valid login', () => {
    assert.ok(passes(loginSchema, { email: 'user@example.com', password: 'anypassword' }))
  })

  it('rejects empty password', () => {
    assert.ok(fails(loginSchema, { email: 'user@example.com', password: '' }))
  })

  it('rejects missing email', () => {
    assert.ok(fails(loginSchema, { password: 'pass' }))
  })
})

// ─────────────────────────────────────────────
// forgotPasswordSchema
// ─────────────────────────────────────────────

describe('forgotPasswordSchema', () => {
  it('accepts a valid email', () => {
    assert.ok(passes(forgotPasswordSchema, { email: 'user@example.com' }))
  })

  it('rejects an invalid email', () => {
    assert.ok(fails(forgotPasswordSchema, { email: 'invalid' }))
  })
})

// ─────────────────────────────────────────────
// resetPasswordSchema
// ─────────────────────────────────────────────

describe('resetPasswordSchema', () => {
  it('accepts valid reset', () => {
    assert.ok(passes(resetPasswordSchema, {
      token: 'valid-reset-token-abc',
      password: 'NewStr0ng!Pass@word',
      confirmPassword: 'NewStr0ng!Pass@word',
    }))
  })

  it('rejects empty token', () => {
    assert.ok(fails(resetPasswordSchema, { token: '', password: 'NewStr0ng!Pass@word', confirmPassword: 'NewStr0ng!Pass@word' }))
  })
})

// ─────────────────────────────────────────────
// verifyEmailSchema
// ─────────────────────────────────────────────

describe('verifyEmailSchema', () => {
  it('accepts a non-empty token', () => {
    assert.ok(passes(verifyEmailSchema, { token: 'abc123' }))
  })

  it('rejects an empty token', () => {
    assert.ok(fails(verifyEmailSchema, { token: '' }))
  })
})

// ─────────────────────────────────────────────
// createPostSchema
// ─────────────────────────────────────────────

describe('createPostSchema', () => {
  const valid = {
    displayName: 'Anonymous User',
    where: 'WhatsApp group',
    category: 'UPI_PAYMENT_FRAUD',
    story: 'I received a call from someone claiming to be my bank manager. They asked for my OTP to upgrade my account. I was suspicious and did not share it.',
    actionTaken: 'I hung up and called the official bank helpline to report the incident.',
    language: 'en',
  }

  it('accepts a valid post', () => {
    assert.ok(passes(createPostSchema, valid))
  })

  it('accepts a short community message', () => {
    assert.ok(passes(createPostSchema, { ...valid, story: 'Stay alert online.' }))
  })

  it('rejects story longer than 2000 chars', () => {
    assert.ok(fails(createPostSchema, { ...valid, story: 'x'.repeat(2001) }))
  })

  it('allows a post without an action summary', () => {
    assert.ok(passes(createPostSchema, { ...valid, actionTaken: undefined }))
  })

  it('rejects actionTaken longer than 500 chars', () => {
    assert.ok(fails(createPostSchema, { ...valid, actionTaken: 'x'.repeat(501) }))
  })

  it('rejects invalid scam category', () => {
    assert.ok(fails(createPostSchema, { ...valid, category: 'INVALID_CATEGORY' }))
  })

  it('accepts Devanagari text in story', () => {
    assert.ok(passes(createPostSchema, {
      ...valid,
      story: 'मुझे एक फोन आया और कहा कि मेरा बैंक अकाउंट बंद हो जाएगा। मैंने कोई जानकारी नहीं दी और कॉल काट दिया।',
    }))
  })

  it('defaults language to "en" when not provided', () => {
    const { language: _, ...withoutLang } = valid
    assert.equal(_, 'en')
    const result = createPostSchema.safeParse(withoutLang)
    assert.ok(result.success)
    if (result.success) {
      assert.equal(result.data.language, 'en')
    }
  })

  it('strips unknown keys', () => {
    const result = createPostSchema.safeParse({ ...valid, adminFlag: true })
    assert.ok(result.success)
    if (result.success) {
      assert.ok(!('adminFlag' in result.data))
    }
  })
})

// ─────────────────────────────────────────────
// reactionSchema
// ─────────────────────────────────────────────

describe('reactionSchema', () => {
  it('accepts a valid reaction', () => {
    assert.ok(passes(reactionSchema, { postId: 'cjld2cyuq0000t3rmniod1foy', type: 'SHIELD' }))
  })

  it('rejects invalid reaction type', () => {
    assert.ok(fails(reactionSchema, { postId: 'cjld2cyuq0000t3rmniod1foy', type: 'LOVE' }))
  })

  it('rejects empty postId', () => {
    assert.ok(fails(reactionSchema, { postId: '', type: 'SHIELD' }))
  })
})

describe('createActionSchema', () => {
  it('accepts a supported action and strips client-supplied fields', () => {
    assert.deepEqual(createActionSchema.parse({ type: 'ENABLED_2FA', userId: 'attacker' }), { type: 'ENABLED_2FA' })
  })

  it('rejects an unsupported action type', () => {
    assert.ok(fails(createActionSchema, { type: 'MAKE_ADMIN' }))
  })
})

// ─────────────────────────────────────────────
// updateProfileSchema
// ─────────────────────────────────────────────

describe('updateProfileSchema', () => {
  it('accepts empty object (all optional)', () => {
    assert.ok(passes(updateProfileSchema, {}))
  })

  it('accepts valid bio', () => {
    assert.ok(passes(updateProfileSchema, { bio: 'I help people stay safe online.' }))
  })

  it('rejects bio longer than 500 chars', () => {
    assert.ok(fails(updateProfileSchema, { bio: 'x'.repeat(501) }))
  })

  it('accepts valid IndianState', () => {
    assert.ok(passes(updateProfileSchema, { state: 'MAHARASHTRA' }))
  })

  it('rejects invalid IndianState', () => {
    assert.ok(fails(updateProfileSchema, { state: 'INVALID_STATE' }))
  })

  it('accepts valid ageBand', () => {
    assert.ok(passes(updateProfileSchema, { ageBand: 'AGE_25_34' }))
  })

  it('accepts valid userType', () => {
    assert.ok(passes(updateProfileSchema, { userType: 'STUDENT' }))
  })
})

// ─────────────────────────────────────────────
// moderatePostSchema
// ─────────────────────────────────────────────

describe('moderatePostSchema', () => {
  it('accepts a valid moderation action', () => {
    assert.ok(passes(moderatePostSchema, {
      postId: 'cjld2cyuq0000t3rmniod1foy',
      status: 'REMOVED',
      moderatorNote: 'Contains contact information.',
    }))
  })

  it('accepts without moderatorNote', () => {
    assert.ok(passes(moderatePostSchema, {
      postId: 'cjld2cyuq0000t3rmniod1foy',
      status: 'VISIBLE',
    }))
  })

  it('rejects moderatorNote longer than 500 chars', () => {
    assert.ok(fails(moderatePostSchema, {
      postId: 'cjld2cyuq0000t3rmniod1foy',
      status: 'VISIBLE',
      moderatorNote: 'x'.repeat(501),
    }))
  })

  it('rejects invalid status', () => {
    assert.ok(fails(moderatePostSchema, {
      postId: 'cjld2cyuq0000t3rmniod1foy',
      status: 'PUBLISHED',
    }))
  })
})

// ─────────────────────────────────────────────
// updateRoleSchema
// ─────────────────────────────────────────────

describe('updateRoleSchema', () => {
  it('accepts USER role', () => {
    assert.ok(passes(updateRoleSchema, { role: 'USER' }))
  })

  it('accepts CONTRIBUTOR role', () => {
    assert.ok(passes(updateRoleSchema, { role: 'CONTRIBUTOR' }))
  })

  it('accepts MODERATOR role', () => {
    assert.ok(passes(updateRoleSchema, { role: 'MODERATOR' }))
  })

  it('rejects ADMIN role (cannot be granted via API)', () => {
    assert.ok(fails(updateRoleSchema, { role: 'ADMIN' }))
  })

  it('rejects unknown role', () => {
    assert.ok(fails(updateRoleSchema, { role: 'SUPERUSER' }))
  })
})

describe('administrator boundary schemas', () => {
  it('accepts account status changes only from the explicit allowlist', () => {
    assert.ok(passes(updateAccountStatusSchema, { status: 'SUSPENDED' }))
    assert.ok(fails(updateAccountStatusSchema, { status: 'DELETED' }))
  })

  it('normalizes bootstrap email and strips unknown privilege fields', () => {
    assert.deepEqual(adminBootstrapSchema.parse({ email: 'ADMIN@example.com', secret: 'bootstrap-secret', role: 'ADMIN' }), {
      email: 'admin@example.com', secret: 'bootstrap-secret',
    })
  })
})
