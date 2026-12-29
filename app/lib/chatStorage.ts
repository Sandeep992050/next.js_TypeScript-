import { logger } from './logger'
import type { ChatMessage, ChatSession } from './types'

export const STORAGE_KEY = 'chat-app:sessions'
export const DELETED_KEY = 'chat-app:deleted'
const MAX_DELETED_IDS = 500
export const DEFAULT_TITLE = 'New chat'
const TITLE_MAX_LENGTH = 40


function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = crypto.getRandomValues(new Uint8Array(16))
    bytes[6] = (bytes[6] & 0x0f) | 0x40
    bytes[8] = (bytes[8] & 0x3f) | 0x80
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
  }
  return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

// Empty messages are leftovers of replies that were interrupted before they started.
function cleanMessages(value: unknown): ChatMessage[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((m): ChatMessage[] => {
    if (!isObject(m) || typeof m.content !== 'string' || !m.content) return []
    if (m.role !== 'user' && m.role !== 'assistant' && m.role !== 'system') return []

    const message: ChatMessage = { role: m.role, content: m.content }
    if (m.error === true) message.error = true
    if (Array.isArray(m.branches)) {
      const branches = m.branches.map(cleanMessages)
      const active = m.activeBranch
      if (branches.every((b) => b.length > 0) && typeof active === 'number' && branches[active]) {
        message.branches = branches
        message.activeBranch = active
      }
    }
    return [message]
  })
}

/** Reads saved chats, skipping anything damaged instead of letting it crash the app. */
export function parseSessions(raw: string | null): ChatSession[] {
  if (!raw) return []
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.flatMap((s): ChatSession[] => {
      if (!isObject(s) || typeof s.id !== 'string' || !s.id || !Array.isArray(s.messages)) return []
      return [
        {
          id: s.id,
          title: typeof s.title === 'string' && s.title ? s.title : DEFAULT_TITLE,
          messages: cleanMessages(s.messages),
          createdAt: typeof s.createdAt === 'number' ? s.createdAt : 0,
          updatedAt: typeof s.updatedAt === 'number' ? s.updatedAt : 0,
        },
      ]
    })
  } catch {
    return []
  }
}

export function loadSessions(): ChatSession[] {
  if (typeof window === 'undefined') return []
  try {
    return parseSessions(window.localStorage.getItem(STORAGE_KEY))
  } catch {
    return []
  }
}

export function saveSessions(sessions: ChatSession[]): void {
  if (typeof window === 'undefined') return
  try {
    const json = JSON.stringify(sessions)
    if (json !== window.localStorage.getItem(STORAGE_KEY)) window.localStorage.setItem(STORAGE_KEY, json)
  } catch (err) {
    logger.warn('storage: could not save chats', { error: err instanceof Error ? err.message : String(err) })
  }
}

// Deleted ids are remembered so another open tab can't save a deleted chat back.
export function loadDeletedIds(): Set<string> {
  if (typeof window === 'undefined') return new Set()
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(DELETED_KEY) ?? '[]')
    return new Set(Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : [])
  } catch {
    return new Set()
  }
}

export function markDeleted(id: string): void {
  if (typeof window === 'undefined') return
  try {
    const ids = [...loadDeletedIds().add(id)].slice(-MAX_DELETED_IDS)
    window.localStorage.setItem(DELETED_KEY, JSON.stringify(ids))
  } catch (err) {
    logger.warn('storage: could not record deleted chat', { error: err instanceof Error ? err.message : String(err) })
  }
}

/**
 * Combines two copies of the chat list, newest chat first. The most recently
 * updated copy of a chat wins; on a tie, the one from `preferred`.
 */
export function mergeSessions(preferred: ChatSession[], other: ChatSession[]): ChatSession[] {
  const byId = new Map(preferred.map((s) => [s.id, s]))
  for (const s of other) {
    const existing = byId.get(s.id)
    if (!existing || s.updatedAt > existing.updatedAt) byId.set(s.id, s)
  }
  return [...byId.values()].sort((a, b) => b.createdAt - a.createdAt || (a.id < b.id ? -1 : 1))
}

export function createSession(): ChatSession {
  const now = Date.now()
  return {
    id: generateId(),
    title: DEFAULT_TITLE,
    messages: [],
    createdAt: now,
    updatedAt: now,
  }
}

export function titleFromContent(content: string): string {
  const trimmed = content.trim().replace(/\s+/g, ' ')
  return trimmed.length > TITLE_MAX_LENGTH ? `${trimmed.slice(0, TITLE_MAX_LENGTH)}…` : trimmed
}
