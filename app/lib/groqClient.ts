import { logger } from './logger'
import type { ChatMessage } from './types'

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions'
const MODEL = 'openai/gpt-oss-120b'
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

function parseDelta(line: string, requestId: string): string | undefined {
  const trimmed = line.trim()
  if (!trimmed.startsWith('data:')) return
  const data = trimmed.slice(5).trim()
  if (data === '[DONE]') return

  let parsed
  try {
    parsed = JSON.parse(data)
  } catch {
    logger.warn('groq: failed to parse stream chunk', { requestId, data })
    return
  }
  // Groq can fail after it has started answering, and reports that inside the stream.
  if (parsed.error) throw new GroqError(parsed.error.message ?? 'Groq stopped the reply', 502)
  return parsed.choices?.[0]?.delta?.content
}

export async function* streamGroqCompletion(
  apiKey: string,
  messages: ChatMessage[],
  requestId: string,
  signal?: AbortSignal
): AsyncGenerator<string> {
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const controller = new AbortController()
    const abort = () => controller.abort()
    if (signal?.aborted) abort()
    signal?.addEventListener('abort', abort)

    // The timeout limits each wait for Groq, not the whole answer, so long replies aren't cut off.
    let timedOut = false
    const withTimeout = async <T>(work: Promise<T>): Promise<T> => {
      const timer = setTimeout(() => {
        timedOut = true
        controller.abort()
      }, REQUEST_TIMEOUT_MS)
      try {
        return await work
      } finally {
        clearTimeout(timer)
      }
    }

    let started = false
    try {
      const body = await withTimeout(requestGroqStream(apiKey, messages, controller.signal))
      const reader = body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await withTimeout(reader.read())
        buffer += done ? decoder.decode() : decoder.decode(value, { stream: true })

        const lines = buffer.split('\n')
        buffer = done ? '' : (lines.pop() ?? '')

        for (const line of lines) {
          const delta = parseDelta(line, requestId)
          if (delta) {
            started = true
            yield delta
          }
        }
        if (done) return
      }
    } catch (err) {
      if (signal?.aborted) throw err

      const status = err instanceof GroqError ? err.status : 0
      // Once text has been sent, a retry would repeat the answer from the start.
      const retryable = !started && (timedOut || status === 0 || isRetryableStatus(status))

      if (!retryable || attempt === MAX_RETRIES) {
        if (err instanceof GroqError) throw err
        if (timedOut) throw new GroqError('Groq request timed out', 502)
        throw new GroqError(started ? 'Lost connection to Groq before the reply finished' : 'Failed to reach Groq API', 502)
      }

      const backoffMs = 300 * 2 ** attempt
      logger.warn('groq: retrying after failure', {
        requestId,
        attempt,
        backoffMs,
        error: err instanceof Error ? err.message : String(err),
      })
      await new Promise((resolve) => setTimeout(resolve, backoffMs))
    } finally {
      signal?.removeEventListener('abort', abort)
      // Also releases the connection when the caller stops reading early.
      controller.abort()
    }
  }
}
