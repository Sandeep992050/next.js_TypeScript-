export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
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
