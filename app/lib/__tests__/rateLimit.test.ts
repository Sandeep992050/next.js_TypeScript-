import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { checkRateLimit as CheckRateLimit, getClientKey as GetClientKey } from '../rateLimit'

// rateLimit.ts keeps its bucket Map at module scope, so each test resets the
// module registry and re-imports it to start from a clean slate.
let checkRateLimit: typeof CheckRateLimit
let getClientKey: typeof GetClientKey

beforeEach(async () => {
  vi.resetModules()
  vi.useFakeTimers()
  const mod = await import('../rateLimit')
  checkRateLimit = mod.checkRateLimit
  getClientKey = mod.getClientKey
})

afterEach(() => {
  vi.useRealTimers()
})

describe('checkRateLimit', () => {
  it('allows the first request for a new key', () => {
    const result = checkRateLimit('client-a')
    expect(result.allowed).toBe(true)
    expect(result.remaining).toBe(19)
  })

  it('tracks separate buckets per key', () => {
    checkRateLimit('client-a')
    const result = checkRateLimit('client-b')
    expect(result.remaining).toBe(19)
  })

  it('decrements remaining on each request within the window', () => {
    checkRateLimit('client-a')
    checkRateLimit('client-a')
    const result = checkRateLimit('client-a')
    expect(result.remaining).toBe(17)
  })

  it('blocks the 21st request within the same window', () => {
    for (let i = 0; i < 20; i++) checkRateLimit('client-a')
    const result = checkRateLimit('client-a')
    expect(result.allowed).toBe(false)
    expect(result.remaining).toBe(0)
  })

  it('resets the bucket after the window expires', () => {
    for (let i = 0; i < 20; i++) checkRateLimit('client-a')
    expect(checkRateLimit('client-a').allowed).toBe(false)

    vi.advanceTimersByTime(60_001)

    const result = checkRateLimit('client-a')
    expect(result.allowed).toBe(true)
    expect(result.remaining).toBe(19)
  })
})

describe('getClientKey', () => {
  it('uses the first x-forwarded-for entry', () => {
    const request = new Request('https://example.com', {
      headers: { 'x-forwarded-for': '1.2.3.4, 5.6.7.8' },
    })
    expect(getClientKey(request)).toBe('1.2.3.4')
  })

  it('falls back to x-real-ip when x-forwarded-for is absent', () => {
    const request = new Request('https://example.com', {
      headers: { 'x-real-ip': '9.9.9.9' },
    })
    expect(getClientKey(request)).toBe('9.9.9.9')
  })

  it('falls back to "unknown" when no IP headers are present', () => {
    const request = new Request('https://example.com')
    expect(getClientKey(request)).toBe('unknown')
  })
})
