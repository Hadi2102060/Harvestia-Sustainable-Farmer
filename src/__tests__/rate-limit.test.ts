import { describe, expect, it } from 'vitest'
import { formatRateLimitSubject } from '../../supabase/functions/_shared/rate-limit'

describe('formatRateLimitSubject', () => {
  it('formats a digest as a valid deterministic UUID for anonymous client rate limits', () => {
    const digest = Uint8Array.from({ length: 16 }, (_, index) => index)
    const subject = formatRateLimitSubject(digest)

    expect(subject).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i)
    expect(formatRateLimitSubject(digest)).toBe(subject)
  })

  it('rejects a digest shorter than a UUID', () => {
    expect(() => formatRateLimitSubject(new Uint8Array(15))).toThrow(RangeError)
  })
})
