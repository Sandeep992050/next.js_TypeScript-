// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { POST } from '../route'

function chatRequest() {
  return new Request('http://localhost/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages: [{ role: 'user', content: 'Hi' }] }),
  })
}

describe('POST /api/chat', () => {
  beforeEach(() => {
    vi.stubEnv('GROQ_API_KEY', 'test-key')
    vi.stubGlobal('fetch', vi.fn())
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it('cancels the Groq request when the client disconnects', async () => {
    let groqSignal: AbortSignal | undefined
    vi.mocked(fetch).mockImplementation(async (_url, init) => {
      groqSignal = init?.signal ?? undefined
      const body = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(new TextEncoder().encode('data: {"choices":[{"delta":{"content":"Hi"}}]}\n\n'))
          groqSignal?.addEventListener('abort', () => controller.error(groqSignal?.reason))
        },
      })
      return new Response(body)
    })

    const response = await POST(chatRequest())
    const reader = response.body!.getReader()
    await reader.read()
    await reader.cancel()

    await vi.waitFor(() => expect(groqSignal?.aborted).toBe(true))
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('reports a Groq failure as an error event', async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify({ error: { message: 'No such model' } }), { status: 404 })
    )
    const text = await (await POST(chatRequest())).text()
    expect(text.trim()).toBe(JSON.stringify({ type: 'error', message: 'No such model' }))
  })
})
