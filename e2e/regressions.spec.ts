import { test, expect, type Page } from '@playwright/test'
import { clearChatStorage, mockChatApi, mockSlowChat } from './helpers'

const STORAGE_KEY = 'chat-app:sessions'

type StoredMessage = { role: string; content: string }

function session(id: string, messages: StoredMessage[], title = `Chat ${id}`) {
  return { id, title, messages, createdAt: 1, updatedAt: 1 }
}

async function seed(page: Page, value: unknown) {
  await page.addInitScript(
    ([key, json]) => {
      if (window.sessionStorage.getItem('seeded')) return
      window.sessionStorage.setItem('seeded', '1')
      window.localStorage.setItem(key, json)
    },
    [STORAGE_KEY, JSON.stringify(value)]
  )
}

async function send(page: Page, text: string) {
  await page.locator('textarea').fill(text)
  await page.locator('textarea').press('Enter')
}

// Records what the UI sends, and answers with "ok".
async function captureRequests(page: Page) {
  const requests: StoredMessage[][] = []
  await page.route('**/api/chat', async (route) => {
    requests.push(route.request().postDataJSON().messages)
    await route.fulfill({
      contentType: 'application/x-ndjson',
      body: '{"type":"delta","content":"ok"}\n{"type":"done"}\n',
    })
  })
  return requests
}

const messagesOf = (page: Page) => page.getByTestId('messages')

test('a chat keeps working after a very long reply', async ({ page }) => {
  await seed(page, [session('a', [{ role: 'user', content: 'q' }, { role: 'assistant', content: 'a'.repeat(20_000) }])])
  const requests = await captureRequests(page)
  await page.goto('/')
  await send(page, 'next')
  await expect(messagesOf(page).getByText('ok', { exact: true })).toBeVisible()
  expect(Math.max(...requests[0].map((m) => m.content.length))).toBeLessThanOrEqual(8000)
  expect(requests[0].at(-1)?.content).toBe('next')
})

test('a chat keeps working past 100 messages', async ({ page }) => {
  const history = Array.from({ length: 120 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: `m${i}` }))
  await seed(page, [session('a', history)])
  const requests = await captureRequests(page)
  await page.goto('/')
  await send(page, 'next')
  await expect(messagesOf(page).getByText('ok', { exact: true })).toBeVisible()
  expect(requests[0].length).toBeLessThanOrEqual(100)
})

test('stopping before the first word leaves a usable chat', async ({ page }) => {
  await clearChatStorage(page)
  await page.route('**/api/chat', () => {})
  await page.goto('/')
  await send(page, 'one')
  await page.getByTitle('Stop generating').click()
  await expect(page.getByTitle('Send')).toBeVisible()
  await expect(page.locator('.animate-bounce')).toHaveCount(0)

  await page.unroute('**/api/chat')
  const requests = await captureRequests(page)
  await send(page, 'two')
  await expect(messagesOf(page).getByText('ok', { exact: true })).toBeVisible()
  expect(requests[0].every((m) => m.content.length > 0)).toBe(true)
})

test('error bubbles are not sent back to the model', async ({ page }) => {
  await clearChatStorage(page)
  await page.route('**/api/chat', (route) => route.fulfill({ status: 500, json: { error: 'boom' } }))
  await page.goto('/')
  await send(page, 'one')
  await expect(messagesOf(page).getByText(/boom/)).toBeVisible()

  await page.unroute('**/api/chat')
  const requests = await captureRequests(page)
  await send(page, 'two')
  await expect(messagesOf(page).getByText('ok', { exact: true })).toBeVisible()
  expect(JSON.stringify(requests[0])).not.toContain('boom')
})

test('a reply that is cut off is reported', async ({ page }) => {
  await clearChatStorage(page)
  await page.route('**/api/chat', (route) =>
    route.fulfill({ contentType: 'application/x-ndjson', body: '{"type":"delta","content":"half an ans"}\n' })
  )
  await page.goto('/')
  await send(page, 'one')
  await expect(messagesOf(page).getByText(/half an ans/)).toBeVisible()
  await expect(messagesOf(page).getByText(/Error:/)).toBeVisible()
})

test('a message over the length limit cannot be sent', async ({ page }) => {
  await clearChatStorage(page)
  await page.goto('/')
  await page.locator('textarea').fill('a'.repeat(8001))
  await expect(page.getByTitle('Send')).toBeDisabled()
  await expect(page.getByText(/too long/i)).toBeVisible()
})

test('deleting a chat while editing it does not break the next message', async ({ page }) => {
  await seed(page, [
    session('a', [
      { role: 'user', content: 'x1' },
      { role: 'assistant', content: 'y1' },
      { role: 'user', content: 'x2' },
      { role: 'assistant', content: 'y2' },
    ]),
  ])
  await captureRequests(page)
  await page.goto('/')
  await page.getByRole('button', { name: 'Edit' }).last().click()
  await page.getByTitle('Delete chat').click()
  await expect(page.getByText('Editing message')).toHaveCount(0)
  await send(page, 'fresh')
  await expect(messagesOf(page).getByText('ok', { exact: true })).toBeVisible()
})

test('editing the first message keeps a custom chat name', async ({ page }) => {
  await seed(page, [session('a', [{ role: 'user', content: 'q' }, { role: 'assistant', content: 'r' }], 'My name')])
  await captureRequests(page)
  await page.goto('/')
  await page.getByRole('button', { name: 'Edit' }).click()
  await send(page, 'changed')
  await expect(messagesOf(page).getByText('ok', { exact: true })).toBeVisible()
  await expect(page.locator('h1', { hasText: 'My name' })).toBeVisible()
})

test('two tabs keep each other\'s chats', async ({ context }) => {
  const [a, b] = [await context.newPage(), await context.newPage()]
  for (const page of [a, b]) {
    await mockChatApi(page, 'ok')
    await page.goto('/')
    await expect(page.locator('textarea')).toBeVisible()
  }
  await send(a, 'from tab A')
  await expect(messagesOf(a).getByText('ok', { exact: true })).toBeVisible()
  await expect(b.locator('aside').getByText('from tab A')).toBeVisible()
  // Both tabs opened the same empty chat, so B now shows A's conversation.
  await expect(messagesOf(b).getByText('from tab A')).toBeVisible()

  await b.getByText('New chat').click()
  await send(b, 'from tab B')
  await expect(messagesOf(b).getByText('ok', { exact: true })).toBeVisible()
  await expect(a.locator('aside').getByText('from tab B')).toBeVisible()

  // A deletion must reach the other tab too, and stay deleted.
  await a.locator('aside .group', { hasText: 'from tab B' }).getByTitle('Delete chat').click()
  await expect(b.locator('aside').getByText('from tab B')).toHaveCount(0)
  await a.waitForTimeout(800)
  await a.reload()
  await expect(a.locator('aside').getByText('from tab A')).toBeVisible()
  await expect(a.locator('aside').getByText('from tab B')).toHaveCount(0)
})

test('damaged saved data does not crash the app', async ({ page }) => {
  await seed(page, [null, { id: 'x' }, session('good', [{ role: 'user', content: 'still here' }], 'Good chat')])
  await page.goto('/')
  await expect(page.locator('aside').getByText('Good chat')).toBeVisible()
  await expect(messagesOf(page).getByText('still here')).toBeVisible()
})

test('line breaks and unlabelled code blocks render correctly', async ({ page }) => {
  await seed(page, [
    session('a', [
      { role: 'user', content: 'line1\nline2' },
      { role: 'assistant', content: 'Use `inline` code:\n\n```\nplain one\nplain two\n```\n\n[site](https://example.com)' },
    ]),
  ])
  await page.goto('/')
  expect(await messagesOf(page).getByText('line1').innerText()).toBe('line1\nline2')
  await expect(page.locator('pre code')).not.toHaveClass(/text-pink-600/)
  await expect(page.locator('p code')).toHaveClass(/text-pink-600/)
  await expect(page.getByRole('link', { name: 'site' })).toHaveAttribute('target', '_blank')
})

test('you can scroll up while a reply is streaming', async ({ page }) => {
  await clearChatStorage(page)
  await mockSlowChat(page, 200, 25)
  await page.goto('/')
  await send(page, 'long please')
  const box = messagesOf(page)
  await expect.poll(() => box.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeGreaterThan(600)
  // Follows the reply until the user scrolls away.
  expect(await box.evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight)).toBeLessThan(100)
  await box.hover()
  await page.mouse.wheel(0, -400)
  await page.waitForTimeout(800)
  await expect(page.getByTitle('Stop generating')).toBeVisible()
  expect(await box.evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight)).toBeGreaterThan(350)
})

test('the page has a real title', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle('Chat App')
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true })

  test('chats can be renamed and deleted by touch', async ({ page }) => {
    await seed(page, [session('a', [{ role: 'user', content: 'q' }], 'Old name')])
    await page.goto('/')
    await page.getByTitle('Open sidebar').tap()
    await expect(page.getByTitle('Delete chat')).toHaveCSS('opacity', '1')
    await page.getByTitle('Rename chat').tap()
    await page.locator('aside input').fill('New name')
    await page.locator('aside input').press('Enter')
    await expect(page.locator('aside').getByText('New name')).toBeVisible()
    await page.getByTitle('Delete chat').tap()
    await expect(page.locator('aside').getByText('New name')).toHaveCount(0)
  })
})
