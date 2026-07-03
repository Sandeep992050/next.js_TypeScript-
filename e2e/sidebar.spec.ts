import { test, expect } from '@playwright/test'
import { clearChatStorage, mockChatApi } from './helpers'

test.beforeEach(async ({ page }) => {
  await clearChatStorage(page)
})

test('creating a new chat adds a session and clears the composer', async ({ page }) => {
  await mockChatApi(page, 'Reply one')
  await page.goto('/')

  const input = page.locator('textarea')
  const messages = page.getByTestId('messages')
  await input.fill('First session message')
  await input.press('Enter')
  await expect(messages.getByText('Reply one')).toBeVisible()

  await page.getByText('New chat').click()
  await expect(page.getByText('Ask me anything!')).toBeVisible()
  await expect(messages.getByText('First session message')).not.toBeVisible()
})

test('switching back to a previous session restores its messages', async ({ page }) => {
  await mockChatApi(page, 'Reply one')
  await page.goto('/')

  const input = page.locator('textarea')
  const messages = page.getByTestId('messages')
  await input.fill('First session message')
  await input.press('Enter')
  await expect(messages.getByText('Reply one')).toBeVisible()

  await page.getByText('New chat').click()
  await expect(messages.getByText('First session message')).not.toBeVisible()

  await page.locator('aside').getByText('First session message', { exact: true }).click()

  await expect(messages.getByText('First session message')).toBeVisible()
  await expect(messages.getByText('Reply one')).toBeVisible()
})

test('renaming a session updates the sidebar and header title', async ({ page }) => {
  await mockChatApi(page, 'Reply')
  await page.goto('/')

  const input = page.locator('textarea')
  const messages = page.getByTestId('messages')
  await input.fill('A message to create a session')
  await input.press('Enter')
  await expect(messages.getByText('Reply')).toBeVisible()

  await page.locator('aside').getByText('A message to create a session', { exact: true }).dblclick()

  const renameInput = page.locator('aside input')
  await renameInput.fill('My renamed chat')
  await renameInput.press('Enter')

  await expect(page.locator('aside').getByText('My renamed chat')).toBeVisible()
  await expect(page.locator('h1', { hasText: 'My renamed chat' })).toBeVisible()
})

test('deleting the only session replaces it with a fresh empty chat', async ({ page }) => {
  await mockChatApi(page, 'Reply')
  await page.goto('/')

  const input = page.locator('textarea')
  const messages = page.getByTestId('messages')
  await input.fill('Message before delete')
  await input.press('Enter')
  await expect(messages.getByText('Reply')).toBeVisible()

  await page.getByTitle('Delete chat').click()

  await expect(page.getByText('Ask me anything!')).toBeVisible()
  await expect(messages.getByText('Message before delete')).not.toBeVisible()
})
