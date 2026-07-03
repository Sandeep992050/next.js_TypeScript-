import { logger } from './logger'
import type { ChatMessage } from './types'

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions'
const MODEL = 'llama-3.3-70b-versatile'
const REQUEST_TIMEOUT_MS = 30_000
const MAX_RETRIES = 2

export class GroqError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

function isRetryableStatus(status: number) {
  return status === 429 || status >= 500
}

async function requestGroqStream(apiKey: string, messages: ChatMessage[], signal: AbortSignal) {
  const response = await fetch(GROQ_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({ model: MODEL, messages, stream: true }),
    signal,
  })

  if (!response.ok || !response.body) {
    const text = await response.text().catch(() => '')
    let message = `Groq API error (${response.status})`
    try {
      const parsed = JSON.parse(text)
      message = parsed.error?.message ?? message
    } catch {

    }
    throw new GroqError(message, response.status)
  }

  return response.body
}


export async function* streamGroqCompletion(
  apiKey: string,
  messages: ChatMessage[],
  requestId: string
): AsyncGenerator<string> {
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

    try {
      const body = await requestGroqStream(apiKey, messages, controller.signal)
      const reader = body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })

        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''

        for (const line of lines) {
          const trimmed = line.trim()
          if (!trimmed.startsWith('data:')) continue
          const data = trimmed.slice(5).trim()
          if (data === '[DONE]') continue

          try {
            const parsed = JSON.parse(data)
            const delta: string | undefined = parsed.choices?.[0]?.delta?.content
            if (delta) yield delta
          } catch {
            logger.warn('groq: failed to parse stream chunk', { requestId, data })
          }
        }
      }

      clearTimeout(timeout)
      return
    } catch (err) {
      clearTimeout(timeout)

      const status = err instanceof GroqError ? err.status : 0
      const isAbort = err instanceof Error && err.name === 'AbortError'
      const retryable = isAbort || status === 0 || isRetryableStatus(status)

      if (!retryable || attempt === MAX_RETRIES) {
        if (err instanceof GroqError) throw err
        throw new GroqError(isAbort ? 'Groq request timed out' : 'Failed to reach Groq API', 502)
      }

      const backoffMs = 300 * 2 ** attempt
      logger.warn('groq: retrying after failure', {
        requestId,
        attempt,
        backoffMs,
        error: err instanceof Error ? err.message : String(err),
      })
      await new Promise((resolve) => setTimeout(resolve, backoffMs))
    }
  }
}
