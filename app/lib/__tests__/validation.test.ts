import { describe, expect, it } from 'vitest'
import { chatMessageSchema, chatRequestSchema } from '../validation'

describe('chatMessageSchema', () => {
  it('accepts a valid message', () => {
    const result = chatMessageSchema.safeParse({ role: 'user', content: 'Hello' })
    expect(result.success).toBe(true)
  })

  it.each(['system', 'user', 'assistant'] as const)('accepts role "%s"', (role) => {
    const result = chatMessageSchema.safeParse({ role, content: 'Hi' })
    expect(result.success).toBe(true)
  })

  it('rejects an unknown role', () => {
    const result = chatMessageSchema.safeParse({ role: 'admin', content: 'Hi' })
    expect(result.success).toBe(false)
  })

  it('rejects empty content', () => {
    const result = chatMessageSchema.safeParse({ role: 'user', content: '' })
    expect(result.success).toBe(false)
  })

  it('rejects content over 8000 characters', () => {
    const result = chatMessageSchema.safeParse({ role: 'user', content: 'a'.repeat(8001) })
    expect(result.success).toBe(false)
  })

  it('accepts content at exactly the 8000 character limit', () => {
    const result = chatMessageSchema.safeParse({ role: 'user', content: 'a'.repeat(8000) })
    expect(result.success).toBe(true)
  })

  it('rejects a missing content field', () => {
    const result = chatMessageSchema.safeParse({ role: 'user' })
    expect(result.success).toBe(false)
  })
})

describe('chatRequestSchema', () => {
  it('accepts a request with at least one message', () => {
    const result = chatRequestSchema.safeParse({
      messages: [{ role: 'user', content: 'Hi' }],
    })
    expect(result.success).toBe(true)
  })

  it('rejects an empty messages array', () => {
    const result = chatRequestSchema.safeParse({ messages: [] })
    expect(result.success).toBe(false)
  })

  it('rejects more than 100 messages', () => {
    const messages = Array.from({ length: 101 }, () => ({ role: 'user' as const, content: 'Hi' }))
    const result = chatRequestSchema.safeParse({ messages })
    expect(result.success).toBe(false)
  })

  it('accepts exactly 100 messages', () => {
    const messages = Array.from({ length: 100 }, () => ({ role: 'user' as const, content: 'Hi' }))
    const result = chatRequestSchema.safeParse({ messages })
    expect(result.success).toBe(true)
  })

  it('rejects a request missing the messages field', () => {
    const result = chatRequestSchema.safeParse({})
    expect(result.success).toBe(false)
  })
})
