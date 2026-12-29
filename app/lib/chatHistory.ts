import { MAX_MESSAGE_CHARS, MAX_MESSAGES } from './limits'
import type { ChatMessage } from './types'

// Keeps long chats within the model's token limits; older messages drop out first.
const MAX_HISTORY_CHARS = 24_000
const CUT_MARKER = '\n\n[…]\n\n'

// Keeps both ends, so "continue" still works on a long answer.
function shorten(content: string): string {
  if (content.length <= MAX_MESSAGE_CHARS) return content
  const half = Math.floor((MAX_MESSAGE_CHARS - CUT_MARKER.length) / 2)
  return content.slice(0, half) + CUT_MARKER + content.slice(-half)
}

/** Picks what to send to the API: the newest messages that fit, without error bubbles or blanks. */
export function buildRequestMessages(messages: ChatMessage[]): Pick<ChatMessage, 'role' | 'content'>[] {
  const usable = messages.filter((m) => !m.error && m.content.trim())
  const picked: Pick<ChatMessage, 'role' | 'content'>[] = []
  let total = 0

  for (let i = usable.length - 1; i >= 0 && picked.length < MAX_MESSAGES; i--) {
    const content = shorten(usable[i].content)
    if (picked.length > 0 && total + content.length > MAX_HISTORY_CHARS) break
    total += content.length
    picked.unshift({ role: usable[i].role, content })
  }

  // Don't open with an answer whose question was dropped.
  while (picked.length > 1 && picked[0].role === 'assistant') picked.shift()
  return picked
}
