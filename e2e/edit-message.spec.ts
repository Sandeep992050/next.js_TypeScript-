import { test, expect } from '@playwright/test'
import { clearChatStorage, mockChatApi } from './helpers'

test.beforeEach(async ({ page }) => {
  await clearChatStorage(page)
})

test('editing a message creates a branch you can navigate between', async ({ page }) => {
  await mockChatApi(page, 'First reply')
  await page.goto('/')

  const input = page.locator('textarea')
  const messages = page.getByTestId('messages')
  await input.fill('Original question')
  await input.press('Enter')
  await expect(messages.getByText('First reply')).toBeVisible()

  await page.getByRole('button', { name: 'Edit' }).click()
  await expect(page.getByText('Editing message')).toBeVisible()

  await mockChatApi(page, 'Second reply')
  await input.fill('Edited question')
  await input.press('Enter')

  await expect(messages.getByText('Edited question')).toBeVisible()
  await expect(messages.getByText('Second reply')).toBeVisible()
  await expect(messages.getByText('2/2')).toBeVisible()

  await page.getByTitle('Previous version').click()
  await expect(messages.getByText('Original question')).toBeVisible()
  await expect(messages.getByText('First reply')).toBeVisible()
  await expect(messages.getByText('1/2')).toBeVisible()
})

test('cancel edit restores the composer without changing messages', async ({ page }) => {
  await mockChatApi(page, 'A reply')
  await page.goto('/')

  const input = page.locator('textarea')
  const messages = page.getByTestId('messages')
  await input.fill('Keep me')
  await input.press('Enter')
  await expect(messages.getByText('A reply')).toBeVisible()

  await page.getByRole('button', { name: 'Edit' }).click()
  await page.getByText('Cancel').click()

  await expect(page.getByText('Editing message')).not.toBeVisible()
  await expect(messages.getByText('Keep me')).toBeVisible()
  await expect(input).toHaveValue('')
})
