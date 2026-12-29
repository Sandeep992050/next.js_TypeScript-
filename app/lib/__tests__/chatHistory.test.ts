import { describe, expect, it } from 'vitest'
import { buildRequestMessages } from '../chatHistory'
import { chatRequestSchema } from '../validation'
import type { ChatMessage } from '../types'

const user = (content: string): ChatMessage => ({ role: 'user', content })
const assistant = (content: string): ChatMessage => ({ role: 'assistant', content })

describe('buildRequestMessages', () => {
  it('sends a short chat unchanged, without UI-only fields', () => {
    const edited: ChatMessage = { ...user('a'), branches: [[user('x')], [user('a')]], activeBranch: 1 }
    expect(buildRequestMessages([edited, assistant('b'), user('c')])).toEqual([user('a'), assistant('b'), user('c')])
  })

  it('leaves out error bubbles and blank messages', () => {
    const messages = [user('a'), { ...assistant('Error: x'), error: true }, assistant(' '), user('b')]
    expect(buildRequestMessages(messages)).toEqual([user('a'), user('b')])
  })

  it('keeps the start and end of a very long reply', () => {
    const [, reply] = buildRequestMessages([user('q'), assistant(`START${'x'.repeat(20_000)}END`), user('continue')])
    expect(reply.content.startsWith('START')).toBe(true)
    expect(reply.content.endsWith('END')).toBe(true)
  })

  it('always produces a request the API accepts, ending with the newest message', () => {
    const messages = Array.from({ length: 301 }, (_, i) =>
      i % 2 ? assistant('y'.repeat(i * 60)) : user(i === 300 ? 'latest' : 'x'.repeat(1 + (i % 7) * 1000))
    )
    const result = buildRequestMessages(messages)
    expect(chatRequestSchema.safeParse({ messages: result }).success).toBe(true)
    expect(result.at(-1)?.content).toBe('latest')
    expect(result[0].role).toBe('user')
  })
})
