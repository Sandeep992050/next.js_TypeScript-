import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GroqError, streamGroqCompletion } from '../groqClient'
import type { ChatMessage } from '../types'

const MESSAGES: ChatMessage[] = [{ role: 'user', content: 'Hi' }]

function sseBody(dataLines: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder()
  let i = 0
  return new ReadableStream({
    pull(controller) {
      if (i < dataLines.length) {
        controller.enqueue(encoder.encode(dataLines[i]))
        i++
      } else {
        controller.close()
      }
    },
  })
}

function okResponse(dataLines: string[]) {
  return { ok: true, status: 200, body: sseBody(dataLines) } as Response
}

function errorResponse(status: number, message: string) {
  return {
    ok: false,
    status,
    body: null,
    text: async () => JSON.stringify({ error: { message } }),
  } as unknown as Response
}

async function collect(gen: AsyncGenerator<string>): Promise<string[]> {
  const out: string[] = []
  for await (const delta of gen) out.push(delta)
  return out
}

describe('streamGroqCompletion', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn())
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('yields content deltas parsed from the SSE stream', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      okResponse([
        'data: {"choices":[{"delta":{"content":"Hel"}}]}\n\n',
        'data: {"choices":[{"delta":{"content":"lo"}}]}\n\n',
        'data: [DONE]\n\n',
      ])
    )

    const deltas = await collect(streamGroqCompletion('key', MESSAGES, 'req-1'))
    expect(deltas).toEqual(['Hel', 'lo'])
  })

  it('skips malformed JSON lines without throwing', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      okResponse(['data: {not valid json}\n\n', 'data: {"choices":[{"delta":{"content":"ok"}}]}\n\n'])
    )

    const deltas = await collect(streamGroqCompletion('key', MESSAGES, 'req-1'))
    expect(deltas).toEqual(['ok'])
  })

  it('throws a GroqError immediately for a non-retryable status', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(errorResponse(400, 'Bad request'))

    await expect(collect(streamGroqCompletion('key', MESSAGES, 'req-1'))).rejects.toMatchObject({
      message: 'Bad request',
      status: 400,
    })
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('retries a retryable failure and succeeds on the next attempt', async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(errorResponse(503, 'Service unavailable'))
      .mockResolvedValueOnce(okResponse(['data: {"choices":[{"delta":{"content":"hi"}}]}\n\n']))

    const deltas = await collect(streamGroqCompletion('key', MESSAGES, 'req-1'))
    expect(deltas).toEqual(['hi'])
    expect(fetch).toHaveBeenCalledTimes(2)
  })

  it('throws after exhausting all retries on persistent failures', async () => {
    vi.mocked(fetch).mockResolvedValue(errorResponse(500, 'Internal error'))

    await expect(collect(streamGroqCompletion('key', MESSAGES, 'req-1'))).rejects.toBeInstanceOf(GroqError)
    // initial attempt + MAX_RETRIES (2) retries = 3 calls
    expect(fetch).toHaveBeenCalledTimes(3)
  })
})
