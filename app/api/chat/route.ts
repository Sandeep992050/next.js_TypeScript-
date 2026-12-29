import { z } from 'zod'
import { checkRateLimit, getClientKey } from '@/app/lib/rateLimit'
import { chatRequestSchema } from '@/app/lib/validation'
import { GroqError, streamGroqCompletion } from '@/app/lib/groqClient'
import { logger } from '@/app/lib/logger'

export async function POST(request: Request) {
  const requestId = crypto.randomUUID()
  const startedAt = Date.now()
  const clientKey = getClientKey(request)

  const rateLimit = checkRateLimit(clientKey)
  if (!rateLimit.allowed) {
    logger.warn('chat: rate limited', { requestId, clientKey })
    return Response.json(
      { error: 'Too many requests. Please slow down and try again shortly.' },
      {
        status: 429,
        headers: { 'Retry-After': Math.ceil((rateLimit.resetAt - Date.now()) / 1000).toString() },
      }
    )
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Request body must be valid JSON' }, { status: 400 })
  }

  const parsed = chatRequestSchema.safeParse(body)
  if (!parsed.success) {
    return Response.json(
      { error: 'Invalid request', details: z.flattenError(parsed.error) },
      { status: 400 }
    )
  }

  const apiKey = process.env.GROQ_API_KEY?.replace(/[^\x20-\x7E]/g, '').trim()
  if (!apiKey) {
    logger.error('chat: missing GROQ_API_KEY', { requestId })
    return Response.json({ error: 'GROQ_API_KEY is not set' }, { status: 500 })
  }

  const encoder = new TextEncoder()
  // Aborted when the client stops or disconnects, so Groq stops generating too.
  const upstream = new AbortController()
  request.signal.addEventListener('abort', () => upstream.abort())

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: Record<string, unknown>) => {
        controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`))
      }

      try {
        for await (const delta of streamGroqCompletion(apiKey, parsed.data.messages, requestId, upstream.signal)) {
          if (upstream.signal.aborted) break
          send({ type: 'delta', content: delta })
        }
        if (upstream.signal.aborted) return
        send({ type: 'done' })
        logger.info('chat: request completed', {
          requestId,
          durationMs: Date.now() - startedAt,
          messageCount: parsed.data.messages.length,
        })
      } catch (err) {
        if (upstream.signal.aborted) return
        const message = err instanceof GroqError ? err.message : 'Internal server error'
        logger.error('chat: request failed', {
          requestId,
          durationMs: Date.now() - startedAt,
          error: message,
        })
        send({ type: 'error', message })
      } finally {
        if (upstream.signal.aborted) {
          logger.info('chat: client disconnected', { requestId, durationMs: Date.now() - startedAt })
        } else {
          controller.close()
        }
      }
    },
    cancel() {
      upstream.abort()
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Cache-Control': 'no-cache',
      'X-Request-Id': requestId,
    },
  })
}
