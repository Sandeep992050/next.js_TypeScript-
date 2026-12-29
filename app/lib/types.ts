export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
  /** An error bubble: shown to the user, never sent to the model. */
  error?: boolean
  branches?: ChatMessage[][]
  activeBranch?: number
}

export interface ChatSession {
  id: string
  title: string
  messages: ChatMessage[]
  createdAt: number
  updatedAt: number
}
