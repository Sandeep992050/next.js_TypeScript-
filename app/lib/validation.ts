import { z } from 'zod'
import { MAX_MESSAGE_CHARS, MAX_MESSAGES } from './limits'

export const chatMessageSchema = z.object({
  role: z.enum(['system', 'user', 'assistant']),
  content: z.string().min(1).max(MAX_MESSAGE_CHARS),
})

export const chatRequestSchema = z.object({
  messages: z.array(chatMessageSchema).min(1).max(MAX_MESSAGES),
})

export type ChatRequest = z.infer<typeof chatRequestSchema>
