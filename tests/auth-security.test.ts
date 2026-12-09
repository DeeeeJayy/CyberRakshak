import assert from 'node:assert/strict'
import { test } from 'node:test'
import argon2 from 'argon2'

test('password hashes use Argon2id and never equal the submitted password', async () => {
  const password = 'CorrectHorseBattery!42'
  const passwordHash = await argon2.hash(password, { type: argon2.argon2id })

  assert.notEqual(passwordHash, password)
  assert.match(passwordHash, /^\$argon2id\$/)
  assert.equal(await argon2.verify(passwordHash, password), true)
  assert.equal(await argon2.verify(passwordHash, 'WrongPassword!42'), false)
})
