import { test, expect } from '@playwright/test'
import { clearChatStorage, mockChatApi, mockChatApiError } from './helpers'

test.beforeEach(async ({ page }) => {
  await clearChatStorage(page)
})

test('shows the welcome state with suggestions on a fresh session', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('Ask me anything!')).toBeVisible()
  await expect(page.getByText('Explain a complex topic simply')).toBeVisible()
})

test('clicking a suggestion sends it and renders the streamed reply', async ({ page }) => {
  await mockChatApi(page, 'Sure, happy to help with that.')
  await page.goto('/')

  const messages = page.getByTestId('messages')
  await page.getByText('Explain a complex topic simply').click()

  await expect(messages.getByText('Explain a complex topic simply', { exact: true })).toBeVisible()
  await expect(messages.getByText('Sure, happy to help with that.')).toBeVisible()
})

test('typing a message and pressing Enter sends it', async ({ page }) => {
  await mockChatApi(page, 'Hello there!')
  await page.goto('/')

  const input = page.locator('textarea')
  const messages = page.getByTestId('messages')
  await input.fill('Hi, how are you?')
  await input.press('Enter')

  await expect(messages.getByText('Hi, how are you?')).toBeVisible()
  await expect(messages.getByText('Hello there!')).toBeVisible()
  await expect(input).toHaveValue('')
})

test('surfaces an error message when the request fails', async ({ page }) => {
  await mockChatApiError(page, 'GROQ_API_KEY is not set')
  await page.goto('/')

  const input = page.locator('textarea')
  await input.fill('This will fail')
  await input.press('Enter')

  await expect(page.getByTestId('messages').getByText(/GROQ_API_KEY is not set/)).toBeVisible()
})

test('copy button copies the plain-text reply to the clipboard', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await mockChatApi(page, 'Copy me')
  await page.goto('/')

  const input = page.locator('textarea')
  const messages = page.getByTestId('messages')
  await input.fill('Say something')
  await input.press('Enter')

  await expect(messages.getByText('Copy me')).toBeVisible()
  await page.getByRole('button', { name: 'Copy' }).last().click()

  await expect(page.getByText('Copied')).toBeVisible()
  const clipboardText = await page.evaluate(() => navigator.clipboard.readText())
  expect(clipboardText).toBe('Copy me')
})
