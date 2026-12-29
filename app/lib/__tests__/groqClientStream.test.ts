import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GroqError, streamGroqCompletion } from '../groqClient'
import type { ChatMessage } from '../types'

const MESSAGES: ChatMessage[] = [{ role: 'user', content: 'Hi' }]
const encoder = new TextEncoder()

const delta = (content: string) => `data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\n\n`

function respondWith(text: string) {
  return { ok: true, status: 200, body: new Response(text).body } as Response
}

async function collect(gen: AsyncGenerator<string>, out: string[] = []): Promise<string[]> {
  for await (const part of gen) out.push(part)
  return out
}

describe('streamGroqCompletion while streaming', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn())
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('does not restart the answer when the connection drops midway', async () => {
    let sent = false
    const dropping = new ReadableStream<Uint8Array>({
      pull(controller) {
        if (sent) return controller.error(new Error('socket closed'))
        sent = true
        controller.enqueue(encoder.encode(delta('Hello wor')))
      },
    })
    vi.mocked(fetch)
      .mockResolvedValueOnce({ ok: true, status: 200, body: dropping } as Response)
      .mockResolvedValueOnce(respondWith(delta('Hello world')))

    const received: string[] = []
    await expect(collect(streamGroqCompletion('key', MESSAGES, 'req-1'), received)).rejects.toBeInstanceOf(GroqError)
    expect(received).toEqual(['Hello wor'])
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('throws when Groq reports an error inside the stream', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      respondWith(`${delta('partial')}data: {"error":{"message":"Over capacity"}}\n\n`)
    )
    await expect(collect(streamGroqCompletion('key', MESSAGES, 'req-1'))).rejects.toMatchObject({
      message: 'Over capacity',
    })
  })

  it('reads a final event that has no trailing newline', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(respondWith(delta('end').trimEnd()))
    expect(await collect(streamGroqCompletion('key', MESSAGES, 'req-1'))).toEqual(['end'])
  })

  // Sends `count` chunks 20 seconds apart, failing like fetch does on abort.
  function mockSlowStream(count: number, gapMs: number) {
    vi.mocked(fetch).mockImplementation(async (_url, init) => {
      let i = 0
      const body = new ReadableStream<Uint8Array>({
        start(controller) {
          const timer = setInterval(() => {
            if (i++ < count) return controller.enqueue(encoder.encode(delta(String(i))))
            clearInterval(timer)
            controller.close()
          }, gapMs)
          init?.signal?.addEventListener('abort', () => {
            clearInterval(timer)
            controller.error(new DOMException('Aborted', 'AbortError'))
          })
        },
      })
      return { ok: true, status: 200, body } as Response
    })
  }

  it('allows an answer longer than 30s while chunks keep arriving', async () => {
    vi.useFakeTimers()
    mockSlowStream(3, 20_000)
    const result = collect(streamGroqCompletion('key', MESSAGES, 'req-1')).catch((err: Error) => err.message)
    await vi.advanceTimersByTimeAsync(400_000)
    expect(await result).toEqual(['1', '2', '3'])
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('times out when Groq goes silent', async () => {
    vi.useFakeTimers()
    mockSlowStream(1, 40_000)
    const result = collect(streamGroqCompletion('key', MESSAGES, 'req-1')).catch((err: Error) => err.message)
    await vi.advanceTimersByTimeAsync(400_000)
    expect(await result).toBe('Groq request timed out')
  })
})
