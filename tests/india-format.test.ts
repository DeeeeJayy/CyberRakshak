import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { formatIndiaDate, formatIndiaNumber, getIndiaDayStart } from '../src/lib/utils/format'

describe('India locale formatting', () => {
  it('formats dates in the Asia/Kolkata time zone', () => {
    const nearMidnightUtc = new Date('2026-01-01T20:00:00.000Z')
    assert.match(formatIndiaDate(nearMidnightUtc, 'en'), /2 Jan 2026/)
  })

  it('uses Indian number grouping', () => {
    assert.equal(formatIndiaNumber(1234567, 'en'), '12,34,567')
  })

  it('computes the day boundary at midnight in India', () => {
    const instant = new Date('2026-01-01T20:00:00.000Z')
    assert.equal(getIndiaDayStart(instant).toISOString(), '2026-01-01T18:30:00.000Z')
  })
})
