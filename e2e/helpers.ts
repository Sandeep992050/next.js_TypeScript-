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
