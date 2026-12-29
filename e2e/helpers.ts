import type { Page } from '@playwright/test'


export async function mockChatApi(page: Page, reply: string) {
  await page.route('**/api/chat', async (route) => {
    const lines = reply
      .split(' ')
      .map((word, i) => JSON.stringify({ type: 'delta', content: i === 0 ? word : ` ${word}` }))
    lines.push(JSON.stringify({ type: 'done' }))

    await route.fulfill({
      status: 200,
      contentType: 'application/x-ndjson; charset=utf-8',
      body: `${lines.join('\n')}\n`,
    })
  })
}

export async function mockChatApiError(page: Page, message: string) {
  await page.route('**/api/chat', async (route) => {
    await route.fulfill({
      status: 500,
      contentType: 'application/json',
      body: JSON.stringify({ error: message }),
    })
  })
}

export async function clearChatStorage(page: Page) {
  await page.addInitScript(() => {
    window.localStorage.removeItem('chat-app:sessions')
  })
}

// Streams numbered paragraphs one at a time, for tests that need to act mid-reply.
export async function mockSlowChat(page: Page, paragraphs: number, intervalMs: number) {
  await page.addInitScript(
    ([count, interval]) => {
      window.fetch = async () => {
        const encoder = new TextEncoder()
        let i = 0
        const body = new ReadableStream<Uint8Array>({
          async pull(controller) {
            await new Promise((resolve) => setTimeout(resolve, interval))
            if (i === count) {
              controller.enqueue(encoder.encode('{"type":"done"}\n'))
              controller.close()
              return
            }
            controller.enqueue(encoder.encode(`${JSON.stringify({ type: 'delta', content: `Paragraph ${i++}\n\n` })}\n`))
          },
        })
        return new Response(body)
      }
    },
    [paragraphs, intervalMs]
  )
}
